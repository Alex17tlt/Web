import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aggregateCohortSlices,
  buildCohortCsv,
  buildCohortSlices,
  weekStartKey,
} from "../src/lib/cohort-metrics.ts";

const toUsd = (amount, currency) => {
  const code = currency.toUpperCase();
  if (code === "USD") return amount;
  if (code === "EUR") return Math.round(amount * 1.08);
  if (code === "JPY") return Math.round(amount * 0.0067 * 100);
  return null;
};

const ms = (iso) => Date.parse(iso);

test("attributes trial, future upsell (by userId), renewals (1st vs 2nd+), refunds, declines, and statuses", () => {
  const nowMs = ms("2026-12-24T00:00:00Z");

  const { slices, skippedCurrencies } = buildCohortSlices({
    trials: [
      {
        id: "t1",
        userId: "u1",
        email: "u1@x.com",
        funnelSessionId: "sess-1",
        country: "US",
        day: "2026-11-01",
        createdAtMs: ms("2026-11-01T10:00:00Z"),
        amountCents: 99,
        currency: "USD",
      },
      {
        id: "t2",
        userId: "u2",
        email: "u2@x.com",
        funnelSessionId: "sess-2",
        country: "DE",
        day: "2026-12-23",
        createdAtMs: ms("2026-12-23T10:00:00Z"),
        amountCents: 99,
        currency: "EUR",
      },
      {
        id: "t3",
        userId: "u3",
        email: "u3@x.com",
        funnelSessionId: "sess-3",
        country: "US",
        day: "2026-11-01",
        createdAtMs: ms("2026-11-01T12:00:00Z"),
        amountCents: 99,
        currency: "GBP", // unknown rate
      },
    ],
    allUserTrials: [
      { id: "t1", userId: "u1", createdAtMs: ms("2026-11-01T10:00:00Z") },
      // u1 bought a second trial later outside the selected range; upsells after Dec 10 belong to t_later!
      { id: "t_later", userId: "u1", createdAtMs: ms("2026-12-10T10:00:00Z") },
      { id: "t2", userId: "u2", createdAtMs: ms("2026-12-23T10:00:00Z") },
      { id: "t3", userId: "u3", createdAtMs: ms("2026-11-01T12:00:00Z") },
    ],
    upsells: [
      // Belongs to t1 (bought after t1, before t_later)
      { id: "up1", userId: "u1", createdAtMs: ms("2026-11-05T10:00:00Z"), amountCents: 999, currency: "USD", refunded: false },
      // Refunded upsell for t1 -> counted in refunds only, not revenue
      { id: "up2", userId: "u1", createdAtMs: ms("2026-11-06T10:00:00Z"), amountCents: 999, currency: "USD", refunded: true },
      // Belongs to t_later (NOT t1!) -> must not double count into Nov cohort
      { id: "up3", userId: "u1", createdAtMs: ms("2026-12-11T10:00:00Z"), amountCents: 999, currency: "USD", refunded: false },
      // Bought BEFORE t2 -> ignored
      { id: "up_pre", userId: "u2", createdAtMs: ms("2026-12-20T10:00:00Z"), amountCents: 999, currency: "EUR", refunded: false },
    ],
    renewals: [
      // Chronologically second, inserted first to ensure sorting works
      { id: "r2", checkoutId: "t1", paidAtMs: ms("2026-12-04T10:00:00Z"), amountCents: 4199, currency: "USD", status: "paid", refunded: false },
      { id: "r1", checkoutId: "t1", paidAtMs: ms("2026-11-04T10:00:00Z"), amountCents: 4199, currency: "USD", status: "paid", refunded: false },
      // Refunded renewal -> excluded from paid counts & USD
      { id: "r_ref", checkoutId: "t1", paidAtMs: ms("2026-11-09T10:00:00Z"), amountCents: 4199, currency: "USD", status: "refunded", refunded: true },
      // Failed renewal -> counted in renewalDeclined
      { id: "r_fail", checkoutId: "t3", paidAtMs: ms("2026-11-04T12:00:00Z"), amountCents: 4199, currency: "USD", status: "failed", refunded: false },
    ],
    subs: [
      { checkoutId: "t1", status: "active", paymentFailCode: null },
      { checkoutId: "t2", status: "trialing", paymentFailCode: null },
      { checkoutId: "t3", status: "past_due", paymentFailCode: "insufficient_funds" },
    ],
    upsellDeclinedSessions: ["sess-1", "sess-1", "sess-unknown"],
    trialDeclines: [
      { country: "US", day: "2026-11-01", count: 7 },
      { country: "FR", day: "2026-11-02", count: 2 }, // no paid trials in FR, must still appear
    ],
    toUsdCents: toUsd,
    nowMs,
    trialDays: 3,
    r2Days: 33,
  });

  assert.deepEqual(skippedCurrencies, ["GBP"]);

  const usNov = slices.find((s) => s.country === "US" && s.day === "2026-11-01");
  assert.ok(usNov);
  assert.equal(usNov.trials, 2);
  assert.equal(usNov.trialUsdCents, 99); // GBP skipped
  assert.equal(usNov.trialDeclined, 7);
  assert.equal(usNov.upsellCount, 1);
  assert.equal(usNov.upsellUsdCents, 999);
  assert.equal(usNov.upsellRefunded, 1);
  assert.equal(usNov.upsellDeclined, 1); // deduped sess-1
  assert.equal(usNov.r1Matured, 2);
  assert.equal(usNov.r2Matured, 2);
  assert.equal(usNov.r1Count, 1);
  assert.equal(usNov.r1UsdCents, 4199);
  assert.equal(usNov.r2Count, 1);
  assert.equal(usNov.r2UsdCents, 4199);
  assert.equal(usNov.renewalRefunded, 1);
  assert.equal(usNov.renewalDeclined, 1);
  assert.equal(usNov.pastDue, 1);
  assert.deepEqual(usNov.declineCodes, { insufficient_funds: 1 });
  assert.deepEqual(usNov.currencies, ["GBP", "USD"]);

  const deDec = slices.find((s) => s.country === "DE" && s.day === "2026-12-23");
  assert.ok(deDec);
  assert.equal(deDec.trials, 1);
  assert.equal(deDec.trialUsdCents, Math.round(99 * 1.08));
  assert.equal(deDec.upsellCount, 0); // pre-trial upsell ignored
  assert.equal(deDec.r1Matured, 0);
  assert.equal(deDec.r2Matured, 0);
  assert.equal(deDec.activeTrialing, 1);

  const frOnlyDec = slices.find((s) => s.country === "FR" && s.day === "2026-11-02");
  assert.ok(frOnlyDec);
  assert.equal(frOnlyDec.trials, 0);
  assert.equal(frOnlyDec.trialDeclined, 2);

  // Aggregation by country, day, week must preserve exact grand totals.
  const byCountry = aggregateCohortSlices(slices, "country", { US: "США", DE: "Германия", FR: "Франция" });
  const byDay = aggregateCohortSlices(slices, "day");
  const byWeek = aggregateCohortSlices(slices, "week");
  const total = aggregateCohortSlices(slices, "total")[0];

  assert.equal(byCountry.reduce((s, r) => s + r.totalUsdCents, 0), total.totalUsdCents);
  assert.equal(byDay.reduce((s, r) => s + r.totalUsdCents, 0), total.totalUsdCents);
  assert.equal(byWeek.reduce((s, r) => s + r.totalUsdCents, 0), total.totalUsdCents);
  assert.equal(total.totalUsdCents, 99 + 999 + 4199 + 4199 + Math.round(99 * 1.08));
  assert.equal(total.cohortDeclines, 2); // 1 upsell + 1 renewal
  assert.equal(total.trialDeclined, 9); // 7 US + 2 FR
  assert.equal(total.refunds, 2); // 1 upsell + 1 renewal
});

test("weekStartKey anchors weeks to Monday", () => {
  assert.equal(weekStartKey("2026-12-24"), "2026-12-21"); // Thursday -> Monday
  assert.equal(weekStartKey("2026-12-20"), "2026-12-14"); // Sunday -> previous Monday
  assert.equal(weekStartKey("2026-12-21"), "2026-12-21"); // Monday -> itself
});

test("buildCohortCsv emits semicolon-delimited UTF-8 rows with TOTAL footer", () => {
  const { slices } = buildCohortSlices({
    trials: [
      {
        id: "t1",
        userId: "u1",
        email: "a@b.com",
        funnelSessionId: "s1",
        country: "US",
        day: "2026-12-01",
        createdAtMs: ms("2026-12-01T10:00:00Z"),
        amountCents: 99,
        currency: "USD",
      },
    ],
    allUserTrials: [{ id: "t1", userId: "u1", createdAtMs: ms("2026-12-01T10:00:00Z") }],
    upsells: [],
    renewals: [],
    subs: [],
    upsellDeclinedSessions: [],
    trialDeclines: [],
    toUsdCents: toUsd,
    nowMs: ms("2026-12-10T10:00:00Z"),
    trialDays: 3,
  });

  const rows = aggregateCohortSlices(slices, "country", { US: "США" });
  const total = aggregateCohortSlices(slices, "total")[0];
  const csv = buildCohortCsv(rows, total, "country", "2026-12-01", "2026-12-05");
  const lines = csv.split("\r\n");

  assert.equal(lines.length, 3); // header + US + TOTAL
  assert.match(lines[0], /^Код;Страна;/);
  assert.match(lines[1], /^US;США;2026-12-01;2026-12-05;/);
  assert.match(lines[1], /;0\.99;0\.99$/);
  assert.match(lines[2], /^TOTAL;Итого \(1\);/);
});
