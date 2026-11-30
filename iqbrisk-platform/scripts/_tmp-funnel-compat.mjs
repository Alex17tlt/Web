import Database from "better-sqlite3";
import fs from "fs";
import os from "os";
import path from "path";

const file = path.join(os.tmpdir(), `funnel-compat-${Date.now()}.db`);
const db = new Database(file);
db.exec(`
CREATE TABLE funnel_events (
  id text PRIMARY KEY,
  session_id text NOT NULL,
  step text NOT NULL,
  created_at integer NOT NULL
);
CREATE UNIQUE INDEX funnel_events_session_step_idx ON funnel_events (session_id, step);
`);
const insert = db.prepare("INSERT INTO funnel_events (id, session_id, step, created_at) VALUES (?, ?, ?, ?)");
const rows = [
  ["1", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "q1", 1700000000000],
  ["2", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "email", 1700000001000],
  ["3", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "checkout", 1700000002000],
  ["4", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "pay_click_card", 1700000003000],
  ["5", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "trial", 1700000004000],
  ["6", "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "checkout", 1700000005000],
  ["7", "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "trial_card", 1700000006000],
];
for (const row of rows) insert.run(...row);
const before = db.prepare("SELECT id, session_id, step, created_at FROM funnel_events ORDER BY id").all();
const beforeCounts = db.prepare("SELECT step, count(*) AS people FROM funnel_events GROUP BY step ORDER BY step").all();

const table = db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'funnel_events'").get();
if (!table) throw new Error("missing table");
const cols = db.prepare("PRAGMA table_info(funnel_events)").all();
if (!cols.some((col) => col.name === "value")) db.exec("ALTER TABLE funnel_events ADD COLUMN value integer");

const after = db.prepare("SELECT id, session_id, step, created_at, value FROM funnel_events ORDER BY id").all();
if (after.length !== before.length) throw new Error("row count changed");
for (let i = 0; i < before.length; i++) {
  const next = after[i];
  const prev = before[i];
  if (next.id !== prev.id || next.session_id !== prev.session_id || next.step !== prev.step || next.created_at !== prev.created_at) {
    throw new Error("row changed " + next.id);
  }
  if (next.value !== null) throw new Error("value not null");
}
const afterCounts = db.prepare("SELECT step, count(*) AS people FROM funnel_events GROUP BY step ORDER BY step").all();
if (JSON.stringify(afterCounts) !== JSON.stringify(beforeCounts)) throw new Error("counts changed");

db.prepare(
  "INSERT INTO funnel_events (id, session_id, step, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(session_id, step) DO NOTHING",
).run("9", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "checkout", 1999999999999);
const checkout = db
  .prepare("SELECT created_at, value FROM funnel_events WHERE session_id = ? AND step = 'checkout'")
  .get("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
if (checkout.created_at !== 1700000002000 || checkout.value !== null) throw new Error("old checkout row rewritten");

const upsert = db.prepare(
  "INSERT INTO funnel_events (id, session_id, step, value, created_at) VALUES (?, ?, 'checkout_time', ?, ?) ON CONFLICT(session_id, step) DO UPDATE SET value = excluded.value, created_at = excluded.created_at",
);
const now = 1800000000000;
upsert.run("t1", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 12, now);
upsert.run("t2", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 48, now + 15000);
const time = db
  .prepare("SELECT count(*) AS n, max(value) AS value FROM funnel_events WHERE step = 'checkout_time' AND session_id = ?")
  .get("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
if (time.n !== 1 || time.value !== 48) throw new Error("time row " + JSON.stringify(time));

const oldAgain = db.prepare("SELECT id, session_id, step, created_at FROM funnel_events WHERE step != 'checkout_time' ORDER BY id").all();
if (JSON.stringify(oldAgain) !== JSON.stringify(before)) throw new Error("historical rows drifted");

db.prepare(
  "INSERT INTO funnel_events (id, session_id, step, created_at) VALUES ('c1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'pay_click_submit', 1800000001000)",
).run();
const card = db.prepare("SELECT count(*) AS n FROM funnel_events WHERE step = 'pay_click_card'").get();
const submit = db.prepare("SELECT count(*) AS n FROM funnel_events WHERE step = 'pay_click_submit'").get();
if (card.n !== 1 || submit.n !== 1) throw new Error("click steps mixed");

const again = db.prepare("PRAGMA table_info(funnel_events)").all();
if (again.filter((col) => col.name === "value").length !== 1) throw new Error("column");
console.log("compat ok", before.length, "historical rows unchanged");
db.close();
fs.unlinkSync(file);
