import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildPredictsCsv,
  buildPredictsDailySlices,
  buildPredictsTable,
  DEFAULT_PREDICTS_ASSUMPTIONS,
  splitDateRangeIntoChunks,
} from "../src/lib/predicts-metrics.ts";

const toUsd = (amount, currency) => {
  const code = currency.toUpperCase();
  if (code === "USD") return amount;
  if (code === "EUR") return Math.round(amount * 1.08);
  if (code === "JPY") return Math.round(amount * 0.0067 * 100);
  return null;
};

const ms = (iso) => Date.parse(iso);

test("splitDateRangeIntoChunks splits multi-month history into <=90-day chunks", () => {
  const chunks = splitDateRangeIntoChunks("2026-01-01", "2026-05-15", 90);
  assert.equal(chunks.length, 2);
  assert.deepEqual(chunks[0], { from: "2026-01-01", to: "2026-03-31" }); // 90 days
  assert.deepEqual(chunks[1], { from: "2026-04-01", to: "2026-05-15" }); // 45 days
});

test("matches boss worked example: spend+fee, trials, R1, upsells, M2/M3 plan & cumulative profit", () => {
  const trials = [];
  const allUserTrials = [];
  const upsells = [];
  const renewals = [];

  for (let i = 0; i < 1000; i++) {
    const id = `t${i}`;
    const userId = `u${i}`;
    trials.push({
      id,
      userId,
      day: "2026-01-10",
      createdAtMs: ms("2026-01-10T10:00:00Z"),
      amountCents: 0, // match boss example where trial rev is omitted
      currency: "USD",
      refunded: false,
    });
    allUserTrials.push({ id, userId, createdAtMs: ms("2026-01-10T10:00:00Z") });
    if (i < 150) {
      upsells.push({
        id: `up${i}`,
        userId,
        createdAtMs: ms("2026-01-10T10:05:00Z"),
        amountCents: 1000, // $10 × 150 = $1,500
        currency: "USD",
        refunded: false,
      });
    }
    if (i < 300) {
      renewals.push({
        id: `r1_${i}`,
        checkoutId: id,
        paidAtMs: ms("2026-01-13T10:00:00Z"),
        amountCents: 4000, // $40 × 300 = $12,000
        currency: "USD",
        status: "paid",
        refunded: false,
      });
    }
  }

  const { slices } = buildPredictsDailySlices({
    trials,
    allUserTrials,
    upsells,
    renewals,
    toUsdCents: toUsd,
    asOfMs: ms("2026-01-20T00:00:00Z"),
    trialDays: 3,
  });

  // 0% fee with $25,000 raw spend -> $25,000 spend with fee
  const { rows } = buildPredictsTable(
    {
      slices,
      dailySpend: [{ day: "2026-01-10", usdCents: 2_500_000 }],
      rangeFrom: "2026-01-01",
      rangeTo: "2026-01-31",
    },
    "month",
    {
      cardFeePct: 0,
      retentionPct: { r2: 60, r3: 40, r4: 28, r5: 20, r6: 15 },
    },
  );

  assert.equal(rows.length, 1);
  const jan = rows[0];
  assert.equal(jan.label, "Январь 2026");
  assert.equal(jan.trials, 1000);
  assert.equal(jan.costPerTrialUsdCents, 2500); // $25
  assert.equal(jan.steps[1].actualCount, 300);
  assert.equal(jan.steps[1].actualUsdCents, 1_200_000); // $12,000
  assert.equal(jan.costPerR1UsdCents, 8333); // $25,000 / 300 = $83.33
  assert.equal(jan.r1ConvPct, 30);
  assert.equal(jan.upsells, 150);
  assert.equal(jan.upsellConvPct, 15);
  assert.equal(jan.upsellUsdCents, 150_000); // $1,500

  assert.equal(jan.steps[2].planCount, 180);
  assert.equal(jan.steps[2].planUsdCents, 720_000); // $7,200
  assert.equal(jan.steps[3].planCount, 120);
  assert.equal(jan.steps[3].planUsdCents, 480_000); // $4,800

  // M2 plan profit: ($1,500 + $12,000 + $7,200) - $25,000 = -$4,300
  assert.equal(jan.horizons[1].cumPlanProfitUsdCents, -430_000);
  // M3 plan profit: ($1,500 + $12,000 + $7,200 + $4,800) - $25,000 = +$500 (payback month 3!)
  assert.equal(jan.horizons[2].cumPlanProfitUsdCents, 50_000);
  assert.equal(jan.planPaybackMonth, 3);
});

test("tracks card fee %, refunded trials, R1-R6 + R7+, and asOf snapshot cutoff", () => {
  const janTrials = [
    {
      id: "t1",
      userId: "u1",
      day: "2026-01-05",
      createdAtMs: ms("2026-01-05T10:00:00Z"),
      amountCents: 99,
      currency: "USD",
      refunded: false,
    },
    {
      id: "t2",
      userId: "u2",
      day: "2026-01-05",
      createdAtMs: ms("2026-01-05T12:00:00Z"),
      amountCents: 99,
      currency: "USD",
      refunded: true, // refunded trial -> excluded from trialUsdCents, counted in trialRefunded
    },
  ];

  const renewals = [
    { id: "r1", checkoutId: "t1", paidAtMs: ms("2026-01-08T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r2", checkoutId: "t1", paidAtMs: ms("2026-02-07T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r3", checkoutId: "t1", paidAtMs: ms("2026-03-09T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r4", checkoutId: "t1", paidAtMs: ms("2026-04-08T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    // Happens AFTER May 1 cutoff -> must be excluded from May 1 snapshot!
    { id: "r5", checkoutId: "t1", paidAtMs: ms("2026-05-08T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r6", checkoutId: "t1", paidAtMs: ms("2026-06-07T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r7", checkoutId: "t1", paidAtMs: ms("2026-07-07T10:00:00Z"), amountCents: 4000, currency: "USD", status: "paid", refunded: false },
    { id: "r_ref", checkoutId: "t2", paidAtMs: ms("2026-01-08T12:00:00Z"), amountCents: 4000, currency: "USD", status: "refunded", refunded: true },
    { id: "r_fail", checkoutId: "t2", paidAtMs: ms("2026-01-09T12:00:00Z"), amountCents: 4000, currency: "USD", status: "failed", refunded: false },
  ];

  // Snapshot on May 1, 2026 -> sees R1..R4 only, R5 is pending
  const maySnap = buildPredictsDailySlices({
    trials: janTrials,
    allUserTrials: janTrials.map((t) => ({ id: t.id, userId: t.userId, createdAtMs: t.createdAtMs })),
    upsells: [],
    renewals,
    toUsdCents: toUsd,
    asOfMs: ms("2026-05-01T00:00:00Z"),
    trialDays: 3,
  });

  const { rows: mayRows } = buildPredictsTable(
    {
      slices: maySnap.slices,
      dailySpend: [{ day: "2026-01-05", usdCents: 10_000 }], // $100 raw + 3% = $103
      rangeFrom: "2026-01-01",
      rangeTo: "2026-01-31",
    },
    "month",
    DEFAULT_PREDICTS_ASSUMPTIONS,
  );
  const janMay = mayRows[0];
  assert.equal(janMay.spendUsdCents, 10_000);
  assert.equal(janMay.spendFeeUsdCents, 300);
  assert.equal(janMay.spendWithFeeUsdCents, 10_300);
  assert.equal(janMay.trials, 2);
  assert.equal(janMay.trialRefunded, 1);
  assert.equal(janMay.trialUsdCents, 99);
  assert.equal(janMay.renewalRefunded, 1);
  assert.equal(janMay.renewalFailed, 1);
  assert.equal(janMay.steps[1].actualCount, 1);
  assert.equal(janMay.steps[4].actualCount, 1);
  assert.equal(janMay.steps[5].actualCount, 0);
  assert.equal(janMay.steps[5].status, "pending");
  assert.equal(janMay.factTotalUsdCents, 99 + 16_000);
  assert.equal(janMay.factProfitUsdCents, 16_099 - 10_300);

  // Full snapshot on Aug 1 -> sees R1..R6 + R7 extra renewal
  const augSnap = buildPredictsDailySlices({
    trials: janTrials,
    allUserTrials: janTrials.map((t) => ({ id: t.id, userId: t.userId, createdAtMs: t.createdAtMs })),
    upsells: [],
    renewals,
    toUsdCents: toUsd,
    asOfMs: ms("2026-08-01T00:00:00Z"),
    trialDays: 3,
  });
  const byMonth = buildPredictsTable(
    { slices: augSnap.slices, dailySpend: [{ day: "2026-01-05", usdCents: 10_000 }], rangeFrom: "2026-01-01", rangeTo: "2026-01-31" },
    "month",
    DEFAULT_PREDICTS_ASSUMPTIONS,
  );
  const byWeek = buildPredictsTable(
    { slices: augSnap.slices, dailySpend: [{ day: "2026-01-05", usdCents: 10_000 }], rangeFrom: "2026-01-01", rangeTo: "2026-01-31" },
    "week",
    DEFAULT_PREDICTS_ASSUMPTIONS,
  );
  const byDay = buildPredictsTable(
    { slices: augSnap.slices, dailySpend: [{ day: "2026-01-05", usdCents: 10_000 }], rangeFrom: "2026-01-01", rangeTo: "2026-01-31" },
    "day",
    DEFAULT_PREDICTS_ASSUMPTIONS,
  );

  assert.equal(byMonth.total.extraRenewalCount, 1);
  assert.equal(byMonth.total.extraRenewalUsdCents, 4000);
  assert.equal(byMonth.total.factTotalUsdCents, 99 + 28_000);
  assert.equal(byWeek.total.factTotalUsdCents, byMonth.total.factTotalUsdCents);
  assert.equal(byDay.total.factTotalUsdCents, byMonth.total.factTotalUsdCents);

  const csv = buildPredictsCsv(byMonth.rows, byMonth.total, DEFAULT_PREDICTS_ASSUMPTIONS, "2026-08-01");
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Период;С даты;По дату;По состоянию на;/);
  assert.match(lines[1], /^Январь 2026;2026-01-01;2026-01-31;2026-08-01;100\.00;103\.00;/);
});
