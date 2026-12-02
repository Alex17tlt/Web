const Database = require("better-sqlite3");
const db = new Database(process.argv[2]);
db.pragma("foreign_keys = OFF");
const now = Date.now();
const insert = db.prepare(
  "INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, consent_at, funnel_session_id, created_at) VALUES (?, 'attempt', ?, 'en', 'fake', ?, ?, ?, ?, ?, ?, ?)",
);
insert.run("c_alice_trial", "Alice@example.com", "subscription", "paid", 99, "USD", now, "s_alice", now);
insert.run("c_alice_report", "alice@example.com", "report", "fulfilled", 999, "usd", now, "s_alice", now);
insert.run("c_bob", "bob@example.com", "subscription", "paid", 99, "EUR", now, "s_bob", now);
insert.run("c_carol", "carol@example.com", "report", "fulfilled", 999, "JPY", now, "s_carol", now);
insert.run("c_dave", "dave@example.com", "subscription", "paid", 500, "GBP", now, null, now);
insert.run("c_eve", "eve@example.com", "report", "fulfilled", 999, "USD", now, "s_eve", now);
insert.run("c_frank", "frank@example.com", "subscription", "pending", 5000, "USD", now, "s_frank", now);
db.prepare(
  "INSERT INTO report_purchases (id, user_id, attempt_id, checkout_id, amount_cents, currency, refunded_at, created_at) VALUES ('rp_eve', 'u_eve', 'attempt', 'c_eve', 999, 'USD', ?, ?)",
).run(now, now);
const step = db.prepare("INSERT INTO funnel_events (id, session_id, step, flow, created_at) VALUES (?, ?, 'trial', ?, ?)");
step.run("fe_alice", "s_alice", "default", now);
step.run("fe_bob", "s_bob", "other", now);
step.run("fe_carol", "s_carol", "default", now);
const yen = Math.round(999 * 0.0067 * 100);
const eur = Math.round(99 * 1.08);
const revenue = 99 + 999 + eur + yen;
const money = (cents) => new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).format(cents / 100);
console.log(
  JSON.stringify({
    eur,
    yen,
    all: money(Math.round(revenue / 3)),
    total: money(revenue),
    trial: money(99 + eur),
    report: money(999 + yen),
    users: "3",
    filtered: money(Math.round((99 + 999 + yen) / 2)),
    filteredTrial: money(99),
    filteredReport: money(999 + yen),
  }),
);
