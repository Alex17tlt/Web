import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatChargedPrices,
  monthlyRenewalMinor,
  parseStripeBalance,
  profitUsdCents,
  profitWindow,
  renewalForecast,
  summarizeRevenue,
  trialRenewalCohort,
  trialToRenewalRate,
} from "../src/lib/revenue-metrics.ts";

const toUsd = (amount, currency) => {
  const code = currency.toUpperCase();
  if (code === "USD") return amount;
  if (code === "EUR") return Math.round(amount * 1.08);
  if (code === "JPY") return Math.round(amount * 0.0067 * 100);
  return null;
};

test("counts trials and upsells by charged price and keeps unknown currencies out of USD", () => {
  const summary = summarizeRevenue(
    [
      { email: "A@x.com", kind: "subscription", amountCents: 99, currency: "usd", refunded: false },
      { email: "a@x.com", kind: "subscription", amountCents: 99, currency: "USD", refunded: false },
      { email: "b@x.com", kind: "subscription", amountCents: 107, currency: "EUR", refunded: false },
      { email: "c@x.com", kind: "subscription", amountCents: 99, currency: "GBP", refunded: false },
      { email: "d@x.com", kind: "subscription", amountCents: 99, currency: "USD", refunded: true },
      { email: "e@x.com", kind: "report", amountCents: 999, currency: "USD", refunded: false },
      { email: "f@x.com", kind: "report", amountCents: 999, currency: "USD", refunded: true },
    ],
    [
      { email: " A@x.com ", amountCents: 4199, currency: "USD" },
      { email: "b@x.com", amountCents: 3999, currency: "EUR" },
      { email: "g@x.com", amountCents: 4199, currency: "GBP" },
    ],
    toUsd,
  );

  assert.equal(summary.trialCount, 4);
  assert.equal(summary.upsellCount, 1);
  assert.equal(summary.renewalsCount, 3);
  assert.deepEqual(summary.renewalPrices, [
    { amountCents: 3999, currency: "EUR", count: 1 },
    { amountCents: 4199, currency: "GBP", count: 1 },
    { amountCents: 4199, currency: "USD", count: 1 },
  ]);
  assert.deepEqual(summary.trialPrices, [
    { amountCents: 99, currency: "USD", count: 2 },
    { amountCents: 107, currency: "EUR", count: 1 },
    { amountCents: 99, currency: "GBP", count: 1 },
  ]);
  assert.equal(summary.trialUsdCents, 99 + 99 + Math.round(107 * 1.08));
  assert.equal(summary.reportUsdCents, 999);
  assert.equal(summary.renewalUsdCents, 4199 + Math.round(3999 * 1.08));
  assert.equal(summary.payingUsers, 3);
  assert.deepEqual(summary.skippedCurrencies, ["GBP"]);
  assert.equal(formatChargedPrices(summary.trialPrices, (cents, currency) => `${currency} ${cents}`), "2 × USD 99, 1 × EUR 107, 1 × GBP 99");
});

test("trial to first renewal rate ignores an empty matured cohort", () => {
  assert.equal(trialToRenewalRate(0, 0), null);
  assert.equal(trialToRenewalRate(4, 1), 25);
  assert.deepEqual(trialRenewalCohort(4, 0), { matured: 4, converted: 0, rate: 0 });
});

test("renewal forecast multiplies current trials by the conversion rate and list price", () => {
  assert.equal(monthlyRenewalMinor("usd"), 4199);
  assert.equal(monthlyRenewalMinor("EUR"), 3999);
  assert.equal(monthlyRenewalMinor("jpy"), 4199);
  assert.equal(monthlyRenewalMinor("GBP"), null);

  const unknown = renewalForecast(null, [{ currency: "USD" }], monthlyRenewalMinor, toUsd);
  assert.equal(unknown.activeTrials, 1);
  assert.equal(unknown.expectedCount, null);
  assert.equal(unknown.usdCents, null);

  const half = renewalForecast(50, [{ currency: "USD" }, { currency: "USD" }], () => 4199, toUsd);
  assert.equal(half.expectedCount, 1);
  assert.equal(half.usdCents, 4199);

  const mixed = renewalForecast(50, [{ currency: "USD" }, { currency: "GBP" }], monthlyRenewalMinor, toUsd);
  assert.equal(mixed.expectedCount, 1);
  assert.equal(mixed.usdCents, null);
  assert.deepEqual(mixed.skippedCurrencies, ["GBP"]);

  const none = renewalForecast(40, [], monthlyRenewalMinor, toUsd);
  assert.deepEqual(none, { activeTrials: 0, expectedCount: 0, usdCents: 0, skippedCurrencies: [] });
});

test("stripe balance buckets sum available, pending, and both reserve sides", () => {
  const parsed = parseStripeBalance(
    {
      available: [{ amount: 500, currency: "usd" }, { amount: 100, currency: "eur" }],
      pending: [{ amount: 200, currency: "usd" }],
      risk_reserved: { available: [{ amount: 50, currency: "usd" }], pending: [{ amount: 25, currency: "usd" }] },
      settlement_reserved: { pending: [{ amount: 10, currency: "eur" }] },
    },
    toUsd,
  );
  assert.equal(parsed.available.usdCents, 500 + Math.round(100 * 1.08));
  assert.equal(parsed.pending.usdCents, 200);
  assert.equal(parsed.reserve.missing, false);
  assert.equal(parsed.reserve.usdCents, 75 + Math.round(10 * 1.08));

  const absent = parseStripeBalance({ available: [], pending: [{ amount: 0, currency: "usd" }] }, toUsd);
  assert.equal(absent.available.usdCents, 0);
  assert.equal(absent.reserve.missing, true);
  assert.equal(absent.reserve.usdCents, null);

  const unpriced = parseStripeBalance({ available: [{ amount: 10, currency: "gbp" }], pending: [] }, toUsd);
  assert.equal(unpriced.available.usdCents, null);
  assert.deepEqual(unpriced.available.byCurrency, [{ currency: "GBP", amount: 10 }]);
});

test("profit is revenue minus spend, and only when the Meta window matches", () => {
  assert.equal(profitUsdCents(1000, 400), 600);
  assert.equal(profitUsdCents(100, 250), -150);

  assert.equal(profitWindow({ country: "US", flow: "all", fromKey: "2026-01-01", toKey: "2026-01-07", isAllTime: false }).ok, false);
  assert.match(profitWindow({ country: "all", flow: "all", fromKey: "", toKey: "", isAllTime: true }).reason, /всё время/);
  assert.equal(profitWindow({ country: "all", flow: "all", fromKey: "2026-01-01", toKey: "2026-04-01", isAllTime: false }).ok, false);
  assert.deepEqual(profitWindow({ country: null, flow: "quiz", fromKey: "2026-01-01", toKey: "2026-01-07", isAllTime: false }), {
    ok: true,
    funnels: ["/quiz"],
  });
  assert.deepEqual(profitWindow({ country: "all", flow: "test", fromKey: "2026-01-01", toKey: "2026-03-31", isAllTime: false }), {
    ok: true,
    funnels: ["/test"],
  });
  assert.equal(profitWindow({ country: "all", flow: "default", fromKey: "2026-01-01", toKey: "2026-03-31", isAllTime: false }).ok, false);
  assert.equal(profitWindow({ country: "all", flow: "circles", fromKey: "2026-01-01", toKey: "2026-03-31", isAllTime: false }).ok, false);
  assert.equal(profitWindow({ country: "all", flow: "legacy", fromKey: "2026-01-01", toKey: "2026-01-07", isAllTime: false }).ok, false);
});
