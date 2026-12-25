import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import Database from "better-sqlite3";
import { UTM_MAX_VALUE_LENGTH, UtmSchema, cleanUtm, utmEventProps } from "../src/lib/utm.ts";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "iqbrisk-utm-test-"));
process.env.DATABASE_PATH = path.join(tmpDir, "app.db");
const { db, ensureCheckoutUtmColumn } = await import("../src/db/index.ts");

test.after(() => {
  try { db.$client.close(); } catch {}
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
});

test("cleanUtm keeps all 8 Meta ad-creative keys, trims, truncates, and drops junk", () => {
  const longName = "a".repeat(UTM_MAX_VALUE_LENGTH + 45);
  const parsed = UtmSchema.parse({
    source: "  meta  ",
    medium: longName,
    campaign: "Spring Launch",
    content: "Video Hook 3",
    adset_id: "120001",
    campaign_id: "220002",
    ad_id: "320003",
    placement: "Instagram_Reels",
    blank: "   ",
    "bad-key!": "ignored",
  });
  const cleaned = cleanUtm(parsed);
  assert.deepEqual(cleaned, {
    source: "meta",
    medium: "a".repeat(UTM_MAX_VALUE_LENGTH),
    campaign: "Spring Launch",
    content: "Video Hook 3",
    adset_id: "120001",
    campaign_id: "220002",
    ad_id: "320003",
    placement: "Instagram_Reels",
  });
  assert.equal(cleanUtm({}), null);
  assert.equal(cleanUtm({ source: "   " }), null);
  assert.equal(cleanUtm(null), null);
});

test("cleanUtm caps total keys at 20", () => {
  const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k_${i}`, `v_${i}`]));
  assert.equal(Object.keys(cleanUtm(many)).length, 20);
});

test("utmEventProps flattens the 8 attribution keys into utm_* properties", () => {
  assert.deepEqual(
    utmEventProps({
      source: "meta",
      medium: "Adset A",
      campaign: "Camp B",
      content: "Creative C",
      adset_id: "11",
      campaign_id: "22",
      ad_id: "33",
      placement: "feed",
      extra: "ignored",
    }),
    {
      utm_source: "meta",
      utm_medium: "Adset A",
      utm_campaign: "Camp B",
      utm_content: "Creative C",
      utm_adset_id: "11",
      utm_campaign_id: "22",
      utm_ad_id: "33",
      utm_placement: "feed",
    },
  );
  assert.deepEqual(utmEventProps(null), {});
});

test("ensureCheckoutUtmColumn adds checkouts.utm, backfills NULL rows, and preserves explicit values", () => {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE quiz_attempts (id text PRIMARY KEY NOT NULL, utm text);
    CREATE TABLE checkouts (id text PRIMARY KEY NOT NULL, attempt_id text NOT NULL);
    INSERT INTO quiz_attempts (id, utm) VALUES ('a1', '{"source":"meta","ad_id":"999"}');
    INSERT INTO quiz_attempts (id, utm) VALUES ('a2', '{"source":"meta","ad_id":"888"}');
    INSERT INTO quiz_attempts (id, utm) VALUES ('a3', NULL);
    INSERT INTO checkouts (id, attempt_id) VALUES ('c1', 'a1'), ('c2', 'a2'), ('c3', 'a3');
  `);

  ensureCheckoutUtmColumn(sqlite);

  assert.equal(sqlite.prepare("SELECT utm FROM checkouts WHERE id = 'c1'").get().utm, '{"source":"meta","ad_id":"999"}');
  assert.equal(sqlite.prepare("SELECT utm FROM checkouts WHERE id = 'c2'").get().utm, '{"source":"meta","ad_id":"888"}');
  assert.equal(sqlite.prepare("SELECT utm FROM checkouts WHERE id = 'c3'").get().utm, null);

  // Explicit checkout UTM stays untouched on subsequent startups; newly added NULL row still backfills.
  sqlite.exec(`
    UPDATE checkouts SET utm = '{"source":"meta","ad_id":"777"}' WHERE id = 'c1';
    INSERT INTO checkouts (id, attempt_id, utm) VALUES ('c4', 'a2', NULL);
  `);
  ensureCheckoutUtmColumn(sqlite);
  assert.equal(sqlite.prepare("SELECT utm FROM checkouts WHERE id = 'c1'").get().utm, '{"source":"meta","ad_id":"777"}');
  assert.equal(sqlite.prepare("SELECT utm FROM checkouts WHERE id = 'c4'").get().utm, '{"source":"meta","ad_id":"888"}');
  sqlite.close();
});

for (const rel of ["../public/quiz/index.html", "../public/test/index.html"]) {
  test(`${rel} captures all 8 UTM params, keeps valid JS syntax, and forwards utm on lead/complete/checkout`, () => {
    const html = fs.readFileSync(new URL(rel, import.meta.url), "utf8");
    const m = html.match(/<script>\r?\n\{([\s\S]*)\r?\n\}\r?\n<\/script>\r?\n<\/body>/);
    assert.ok(m, "inline quiz script block not found");
    new vm.Script(m[1], { filename: rel });

    const snippet = m[1].match(/const UTM_MAP=\[[\s\S]*?if\(Object\.keys\(nextUtm\)\.length\)\{st\.utm=nextUtm;save\(\)\}/);
    assert.ok(snippet, "UTM_MAP block not found");
    const QS_ = new URLSearchParams(
      "utm_source=meta&utm_medium=Broad+18-45&utm_campaign=IQ+Q4&utm_content=Hook+A&utm_adset_id=101&utm_campaign_id=202&utm_ad_id=303&utm_placement=Instagram_Reels",
    );
    let saved = 0;
    const st = { utm: { source: "old", ad_id: "stale" } };
    vm.runInNewContext(snippet[0], { QS_, st, save: () => { saved += 1; } });
    assert.equal(saved, 1);
    assert.deepEqual({ ...st.utm }, {
      source: "meta",
      medium: "Broad 18-45",
      campaign: "IQ Q4",
      content: "Hook A",
      adset_id: "101",
      campaign_id: "202",
      ad_id: "303",
      placement: "Instagram_Reels",
    });

    // Repeat visit without UTMs preserves prior st.utm.
    vm.runInNewContext(snippet[0], { QS_: new URLSearchParams(""), st, save: () => { saved += 1; } });
    assert.equal(saved, 1);
    assert.equal(st.utm.ad_id, "303");

    // Verify all 4 API call sites include st.utm.
    const forwarded = m[1].match(/if\(st\.utm&&Object\.keys\(st\.utm\)\.length\)body\.utm=st\.utm/g) ?? [];
    assert.equal(forwarded.length, 4);
  });
}
