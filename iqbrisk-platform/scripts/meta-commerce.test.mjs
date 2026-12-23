import assert from "node:assert/strict";
import { test } from "node:test";
import Database from "better-sqlite3";
import { blendedAdRatios, readMetaCommerce } from "../src/lib/meta-commerce.ts";
import { metaWeekRanges } from "../src/lib/meta-insights.ts";

const range = { from: "2026-03-08", to: "2026-03-09" };
const timestamp = Date.parse("2026-03-08T20:00:00Z");
const toUsdCents = (amount, currency) => {
  if (currency === "USD") return amount;
  if (currency === "EUR") return Math.round(amount * 1.1);
  if (currency === "JPY") return Math.round(amount * 0.67);
  return null;
};

function fixture(t) {
  // In-memory fixture; do not import the app's database singleton.
  const sqlite = new Database(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec(`
    CREATE TABLE quiz_attempts (id TEXT PRIMARY KEY, quiz_version TEXT NOT NULL);
    CREATE TABLE checkouts (id TEXT PRIMARY KEY, attempt_id TEXT, kind TEXT, provider TEXT, status TEXT,
                            amount_cents INTEGER, currency TEXT, fulfilled_at INTEGER, created_at INTEGER);
    CREATE TABLE report_purchases (id TEXT PRIMARY KEY, checkout_id TEXT, attempt_id TEXT, amount_cents INTEGER,
                                   currency TEXT, refunded_at INTEGER, created_at INTEGER);
    INSERT INTO quiz_attempts VALUES ('test', 'default'), ('quiz', 'quiz'), ('legacy', 'v1');
  `);
  function checkout(id, { attempt = "test", kind = "subscription", provider = "stripe", status = "fulfilled",
    amount = 99, fulfilledAt = timestamp } = {}) {
    sqlite.prepare("INSERT INTO checkouts VALUES (?,?,?,?,?,?,?,?,?)").run(
      id, attempt, kind, provider, status, amount, "USD", fulfilledAt, Date.parse("2026-02-20T00:00:00Z"),
    );
  }
  function report(id, { checkoutId = id, attempt = "test", amount = 999, currency = "USD",
    refundedAt = null, createdAt = timestamp } = {}) {
    sqlite.prepare("INSERT INTO report_purchases VALUES (?,?,?,?,?,?,?)").run(id, checkoutId, attempt, amount, currency, refundedAt, createdAt);
  }
  const read = (flow = "default") => readMetaCommerce(sqlite, {
    range, weeks: metaWeekRanges(range), timeZone: "America/New_York", flow, toUsdCents,
  });
  return { sqlite, checkout, report, read };
}

test("counts real paid checkouts per flow, and reports use the purchase's own attempt", (t) => {
  const { checkout, report, read } = fixture(t);
  checkout("trial-1");
  checkout("trial-2");
  checkout("trial-quiz", { attempt: "quiz" });
  checkout("legacy-trial", { attempt: "legacy" });
  checkout("free-trial", { amount: 0 });
  checkout("fake-trial", { provider: "fake" });
  checkout("pending-trial", { status: "pending" });
  checkout("no-fulfillment-date", { fulfilledAt: null });
  checkout("report-same-flow", { kind: "report", amount: 5000 });
  report("report-same-flow", { amount: 1800 });
  report("report-same-flow-duplicate", { checkoutId: "report-same-flow", amount: 1800 });
  checkout("report-different-flow", { kind: "report" });
  report("report-different-flow", { attempt: "quiz", amount: 1400 });
  checkout("no-purchase", { kind: "report" });
  checkout("report-legacy", { kind: "report" });
  report("report-legacy", { attempt: "legacy" });
  checkout("refunded", { kind: "report" });
  report("refunded", { amount: 100 });
  report("refunded-duplicate", { checkoutId: "refunded", refundedAt: timestamp });
  checkout("report-free", { kind: "report" });
  report("report-free", { amount: 0 });
  checkout("report-fake", { kind: "report", provider: "fake" });
  report("report-fake");
  checkout("report-pending", { kind: "report", status: "pending" });
  report("report-pending");

  assert.deepEqual(read().total, { paidTrials: 2, paidReports: 1, reportUsdCents: 1800 });
  assert.deepEqual(read("quiz").total, { paidTrials: 1, paidReports: 1, reportUsdCents: 1400 });
});

test("counts both /test split variants when the landing flow is test", (t) => {
  const { sqlite, checkout, read } = fixture(t);
  sqlite.prepare("INSERT INTO quiz_attempts VALUES ('circles', 'circles')").run();
  checkout("trial-original");
  checkout("trial-circles", { attempt: "circles" });
  assert.equal(read("default").total.paidTrials, 1);
  assert.equal(read("circles").total.paidTrials, 1);
  assert.equal(read("test").total.paidTrials, 2);
});

test("applies exact account-local bounds across the DST and Monday boundaries", (t) => {
  const { checkout, report, read } = fixture(t);
  checkout("before", { fulfilledAt: Date.parse("2026-03-08T04:59:59Z") });
  checkout("beginning", { fulfilledAt: Date.parse("2026-03-08T05:00:00Z") });
  checkout("sunday", { fulfilledAt: Date.parse("2026-03-09T03:59:59Z") });
  checkout("monday", { fulfilledAt: Date.parse("2026-03-09T04:00:00Z") });
  checkout("after", { fulfilledAt: Date.parse("2026-03-10T04:00:00Z") });
  checkout("report-fallback", { kind: "report", fulfilledAt: null });
  report("report-fallback", { createdAt: Date.parse("2026-03-09T04:00:00Z") });

  const { total, weekly } = read();
  assert.deepEqual(total, { paidTrials: 3, paidReports: 1, reportUsdCents: 999 });
  assert.deepEqual(weekly.get("2026-03-08"), { paidTrials: 2, paidReports: 0, reportUsdCents: 0 });
  assert.deepEqual(weekly.get("2026-03-09"), { paidTrials: 1, paidReports: 1, reportUsdCents: 999 });
});

test("sums report currencies with the supplied FX and keeps counts when FX is unknown", (t) => {
  const { checkout, report, read } = fixture(t);
  checkout("eur", { kind: "report" });
  report("eur", { currency: "EUR", amount: 1000 });
  checkout("jpy", { kind: "report" });
  report("jpy", { currency: "JPY", amount: 1000 });
  assert.deepEqual(read().total, { paidTrials: 0, paidReports: 2, reportUsdCents: 1770 });
  checkout("unknown", { kind: "report", fulfilledAt: Date.parse("2026-03-09T04:00:00Z") });
  report("unknown", { currency: "GBP" });
  const { total, weekly } = read();
  assert.deepEqual(total, { paidTrials: 0, paidReports: 3, reportUsdCents: null });
  assert.equal(weekly.get("2026-03-08").reportUsdCents, 1770);
  assert.equal(weekly.get("2026-03-09").reportUsdCents, null);
});

test("overall CPA uses summed spend and trials, not the mean of weekly CPAs", (t) => {
  const { checkout, read } = fixture(t);
  checkout("sunday");
  for (const id of ["monday-a", "monday-b", "monday-c"]) {
    checkout(id, { fulfilledAt: Date.parse("2026-03-09T04:00:00Z") });
  }
  const { weekly, total } = read();
  assert.equal(blendedAdRatios(90, weekly.get("2026-03-08"), 9000).trialCpa, 90);
  assert.equal(blendedAdRatios(10, weekly.get("2026-03-09"), 1000).trialCpa, 10 / 3);
  assert.equal(blendedAdRatios(90 + 10, total, 9000 + 1000).trialCpa, 25);
});

test("CPA takes paid trials, not report count; unavailable inputs are not zeros", () => {
  const payments = { paidTrials: 4, paidReports: 2, reportUsdCents: 6000 };
  assert.deepEqual(blendedAdRatios(100, payments, 10000), { trialCpa: 25, reportRoas: 0.6 });
  assert.deepEqual(blendedAdRatios(100, payments, 11000), { trialCpa: 25, reportRoas: 6000 / 11000 });
  assert.deepEqual(blendedAdRatios(100, { ...payments, paidReports: 0, reportUsdCents: 0 }, 10000), { trialCpa: 25, reportRoas: 0 });
  assert.deepEqual(blendedAdRatios(100, { ...payments, paidTrials: 0 }, 10000), { trialCpa: null, reportRoas: 0.6 });
  assert.deepEqual(blendedAdRatios(0, payments, 0), { trialCpa: 0, reportRoas: null });
  assert.deepEqual(blendedAdRatios(null, payments, null), { trialCpa: null, reportRoas: null });
  assert.deepEqual(blendedAdRatios(100, payments, null), { trialCpa: 25, reportRoas: null });
  assert.deepEqual(blendedAdRatios(100, null, 10000), { trialCpa: null, reportRoas: null });
});
