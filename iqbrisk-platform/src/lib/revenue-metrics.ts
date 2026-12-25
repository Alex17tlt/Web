import { offerFor } from "./config";
import { isMetaDateRangeValid, META_FUNNELS, type MetaDateRange } from "./meta-insights";

/** One charged unit price, in the currency Stripe used. */
export type ChargedPrice = {
  amountCents: number;
  currency: string;
  count: number;
};

export function recordChargedPrice(groups: ChargedPrice[], amountCents: number, currency: string) {
  const code = currency.toUpperCase();
  const found = groups.find((group) => group.amountCents === amountCents && group.currency === code);
  if (found) found.count += 1;
  else groups.push({ amountCents, currency: code, count: 1 });
}

export function sortedPrices(groups: ChargedPrice[]): ChargedPrice[] {
  return [...groups].sort(
    (a, b) => b.count - a.count || a.currency.localeCompare(b.currency) || a.amountCents - b.amountCents,
  );
}

/** "120 × $0.99, 8 × €0.99". Extra prices collapse so the line stays readable. */
export function formatChargedPrices(
  groups: ChargedPrice[],
  format: (amountCents: number, currency: string) => string,
  limit = 3,
): string {
  if (!groups.length) return "None in this range";
  const sorted = sortedPrices(groups);
  const shown = sorted.slice(0, limit).map((group) => `${group.count.toLocaleString("en")} × ${format(group.amountCents, group.currency)}`);
  const rest = sorted.length - shown.length;
  return rest > 0 ? `${shown.join(", ")}, +${rest} more` : shown.join(", ");
}

export type RevenueCharge = {
  email: string;
  kind: "subscription" | "report";
  amountCents: number;
  currency: string;
  refunded: boolean;
};

export type RevenueRenewal = {
  email: string | null;
  amountCents: number;
  currency: string;
};

export type RevenueSummary = {
  revenueUsdCents: number;
  payingUsers: number;
  arppuUsdCents: number | null;
  trialUsdCents: number;
  reportUsdCents: number;
  renewalUsdCents: number;
  renewalsCount: number;
  trialCount: number;
  upsellCount: number;
  trialPrices: ChargedPrice[];
  upsellPrices: ChargedPrice[];
  renewalPrices: ChargedPrice[];
  skippedCurrencies: string[];
};

/**
 * Fold paid charges into USD totals. Refunded charges are left out entirely.
 * A currency with no list rate still counts toward quantity and its native price,
 * and stays out of the USD totals.
 */
export function summarizeRevenue(
  charges: Iterable<RevenueCharge>,
  renewals: Iterable<RevenueRenewal>,
  toUsdCents: (amountMinor: number, currency: string) => number | null,
): RevenueSummary {
  const payers = new Set<string>();
  const skipped = new Set<string>();
  let revenueUsdCents = 0;
  let trialUsdCents = 0;
  let reportUsdCents = 0;
  let renewalUsdCents = 0;
  let renewalsCount = 0;
  let trialCount = 0;
  let upsellCount = 0;
  const trialPrices: ChargedPrice[] = [];
  const upsellPrices: ChargedPrice[] = [];
  const renewalPrices: ChargedPrice[] = [];

  for (const charge of charges) {
    if (charge.refunded) continue;
    if (charge.kind === "report") {
      upsellCount += 1;
      recordChargedPrice(upsellPrices, charge.amountCents, charge.currency);
    } else {
      trialCount += 1;
      recordChargedPrice(trialPrices, charge.amountCents, charge.currency);
    }
    const usd = toUsdCents(charge.amountCents, charge.currency);
    if (usd == null) {
      skipped.add(charge.currency.toUpperCase());
      continue;
    }
    revenueUsdCents += usd;
    if (charge.kind === "report") reportUsdCents += usd;
    else trialUsdCents += usd;
    payers.add(charge.email.trim().toLowerCase());
  }

  for (const renewal of renewals) {
    renewalsCount += 1;
    recordChargedPrice(renewalPrices, renewal.amountCents, renewal.currency);
    const usd = toUsdCents(renewal.amountCents, renewal.currency);
    if (usd == null) {
      skipped.add(renewal.currency.toUpperCase());
      continue;
    }
    revenueUsdCents += usd;
    renewalUsdCents += usd;
    if (renewal.email) payers.add(renewal.email.trim().toLowerCase());
  }

  const payingUsers = payers.size;
  return {
    revenueUsdCents,
    payingUsers,
    arppuUsdCents: payingUsers > 0 ? Math.round(revenueUsdCents / payingUsers) : null,
    trialUsdCents,
    reportUsdCents,
    renewalUsdCents,
    renewalsCount,
    trialCount,
    upsellCount,
    trialPrices: sortedPrices(trialPrices),
    upsellPrices: sortedPrices(upsellPrices),
    renewalPrices: sortedPrices(renewalPrices),
    skippedCurrencies: [...skipped].sort(),
  };
}

export type TrialRenewalCohort = {
  matured: number;
  converted: number;
  /** Percent, 0–100. Null when no trial in the cohort has finished its trial window. */
  rate: number | null;
};

/** Converted ÷ matured, as a percent. Null when nothing has matured. */
export function trialToRenewalRate(matured: number, converted: number): number | null {
  if (matured <= 0) return null;
  return (converted / matured) * 100;
}

export function trialRenewalCohort(matured: number, converted: number): TrialRenewalCohort {
  return { matured, converted, rate: trialToRenewalRate(matured, converted) };
}

/** List monthly price for a known checkout currency, in that currency's minor units. */
export function monthlyRenewalMinor(currency: string): number | null {
  const code = currency.toUpperCase();
  if (code !== "USD" && code !== "EUR" && code !== "JPY") return null;
  return offerFor(code).monthlyCents;
}

export type ForecastTrial = { currency: string };

export type RenewalForecast = {
  activeTrials: number;
  /** activeTrials × rate. Null when the rate is unknown. */
  expectedCount: number | null;
  /** Sum of list monthly prices × rate, in USD cents. Null when the rate is unknown or a currency has no list price. */
  usdCents: number | null;
  skippedCurrencies: string[];
};

export function renewalForecast(
  ratePercent: number | null,
  trials: ForecastTrial[],
  monthlyMinor: (currency: string) => number | null,
  toUsdCents: (amountMinor: number, currency: string) => number | null,
): RenewalForecast {
  const activeTrials = trials.length;
  if (ratePercent == null) {
    return { activeTrials, expectedCount: null, usdCents: null, skippedCurrencies: [] };
  }
  const rate = ratePercent / 100;
  const skipped = new Set<string>();
  let basis = 0;
  for (const trial of trials) {
    const code = trial.currency.toUpperCase();
    const monthly = monthlyMinor(code);
    const usd = monthly == null ? null : toUsdCents(monthly, code);
    if (usd == null) {
      skipped.add(code || "UNKNOWN");
      continue;
    }
    basis += usd;
  }
  return {
    activeTrials,
    expectedCount: activeTrials * rate,
    usdCents: skipped.size > 0 ? null : Math.round(basis * rate),
    skippedCurrencies: [...skipped].sort(),
  };
}

type BalanceAmount = { amount: number; currency: string };
type ReserveSide = { available?: BalanceAmount[]; pending?: BalanceAmount[] };

/** The fields we read off Stripe's balance object. Extra fields are ignored. */
export type BalanceSnapshot = {
  available?: BalanceAmount[];
  pending?: BalanceAmount[];
  risk_reserved?: ReserveSide;
  settlement_reserved?: ReserveSide;
};

export type BalanceBucket = {
  /** Null when a present amount has no USD rate, or when a reserve field was absent. */
  usdCents: number | null;
  byCurrency: { currency: string; amount: number }[];
  missing: boolean;
};

export type ParsedBalance = {
  available: BalanceBucket;
  pending: BalanceBucket;
  reserve: BalanceBucket;
};

function addAmounts(into: Map<string, number>, rows: BalanceAmount[] | undefined) {
  for (const row of rows ?? []) {
    if (!row || typeof row.amount !== "number" || typeof row.currency !== "string") continue;
    const code = row.currency.toUpperCase();
    into.set(code, (into.get(code) ?? 0) + row.amount);
  }
}

function bucketFrom(
  amounts: Map<string, number>,
  toUsdCents: (amountMinor: number, currency: string) => number | null,
  missing: boolean,
): BalanceBucket {
  const byCurrency = [...amounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, amount]) => ({ currency, amount }));
  if (missing) return { usdCents: null, byCurrency, missing: true };
  let usd = 0;
  for (const row of byCurrency) {
    const converted = toUsdCents(row.amount, row.currency);
    if (converted == null) return { usdCents: null, byCurrency, missing: false };
    usd += converted;
  }
  return { usdCents: usd, byCurrency, missing: false };
}

/** Available, pending ("expected"), and reserve (risk + settlement, available and pending). */
export function parseStripeBalance(
  balance: BalanceSnapshot,
  toUsdCents: (amountMinor: number, currency: string) => number | null,
): ParsedBalance {
  const available = new Map<string, number>();
  const pending = new Map<string, number>();
  addAmounts(available, balance.available);
  addAmounts(pending, balance.pending);

  const reservePresent = balance.risk_reserved != null || balance.settlement_reserved != null;
  const reserve = new Map<string, number>();
  if (reservePresent) {
    for (const side of [balance.risk_reserved, balance.settlement_reserved]) {
      addAmounts(reserve, side?.available);
      addAmounts(reserve, side?.pending);
    }
  }

  return {
    available: bucketFrom(available, toUsdCents, false),
    pending: bucketFrom(pending, toUsdCents, false),
    reserve: bucketFrom(reserve, toUsdCents, !reservePresent),
  };
}

export type ProfitWindow =
  | { ok: true; funnels: (typeof META_FUNNELS)[number][] }
  | { ok: false; reason: string };

/** Profit is only shown when Meta spend covers the same dates as revenue. */
export function profitWindow(input: {
  country: string | null;
  flow: string;
  fromKey: string;
  toKey: string;
  isAllTime: boolean;
}): ProfitWindow {
  if (input.country && input.country !== "all") {
    return { ok: false, reason: "Для прибыли нужны все страны. Расход Meta не делится по странам." };
  }
  if (input.isAllTime || !input.fromKey || !input.toKey) {
    return { ok: false, reason: "Для прибыли нужен период не длиннее 90 дней. Выручка за всё время не сопоставляется с расходом Meta." };
  }
  const range: MetaDateRange = { from: input.fromKey, to: input.toKey };
  if (!isMetaDateRangeValid(range)) {
    return { ok: false, reason: "Для прибыли нужен период не длиннее 90 дней." };
  }
  if (input.flow === "all") return { ok: true, funnels: [...META_FUNNELS] };
  if (input.flow === "test") return { ok: true, funnels: ["/test"] };
  if (input.flow === "quiz") return { ok: true, funnels: ["/quiz"] };
  if (input.flow === "default" || input.flow === "circles" || input.flow === "triangles" || input.flow === "horizon") {
    return { ok: false, reason: "Прибыль по варианту сплита недоступна: расход Meta общий для всей посадки /test. Откройте вкладку /test." };
  }
  return { ok: false, reason: "Прибыль доступна для всех потоков, /test и /quiz." };
}

export function profitUsdCents(revenueUsdCents: number, spendUsdCents: number) {
  return revenueUsdCents - spendUsdCents;
}
