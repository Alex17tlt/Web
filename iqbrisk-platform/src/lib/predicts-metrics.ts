/**
 * Pure cohort unit-economics & forecast calculations for /funnel/predicts.
 * No DB or Next.js imports so node --test can run these directly.
 */

const RU_MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

/** Monday-first YYYY-MM-DD start of the week containing `day`. */
export function weekStartKey(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - dow);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function shortRuDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return `${d} ${RU_MONTHS_SHORT[m - 1] ?? m}`;
}

export type PredictsGroupBy = "month" | "week" | "day";
export type PredictsStepNumber = 1 | 2 | 3 | 4 | 5 | 6;
export type PredictsRetentionKey = "r2" | "r3" | "r4" | "r5" | "r6";

export const PREDICTS_STEPS: readonly PredictsStepNumber[] = [1, 2, 3, 4, 5, 6];
export const PREDICTS_RETENTION_KEYS: readonly PredictsRetentionKey[] = ["r2", "r3", "r4", "r5", "r6"];
const DAY_MS = 86_400_000;
const CYCLE_DAYS = 30;

export type PredictsAssumptions = {
  /** Card / payment-account commission added on top of Meta spend, percent (e.g. 3 = 3%). */
  cardFeePct: number;
  /** Planned share of 1st-subscription (R1) users/revenue remaining at each renewal month, percent. */
  retentionPct: Record<PredictsRetentionKey, number>;
};

export const DEFAULT_PREDICTS_ASSUMPTIONS: PredictsAssumptions = {
  cardFeePct: 3,
  retentionPct: {
    r2: 60,
    r3: 40,
    r4: 28,
    r5: 20,
    r6: 15,
  },
};

export type PredictsTrialInput = {
  id: string;
  userId: string | null;
  day: string; // YYYY-MM-DD in UTC+3
  createdAtMs: number;
  amountCents: number;
  currency: string;
  refunded: boolean;
};

export type PredictsUserTrialRef = {
  id: string;
  userId: string;
  createdAtMs: number;
};

export type PredictsUpsellInput = {
  id: string;
  userId: string;
  createdAtMs: number;
  amountCents: number;
  currency: string;
  refunded: boolean;
};

export type PredictsRenewalInput = {
  id: string;
  checkoutId: string;
  paidAtMs: number;
  amountCents: number;
  currency: string;
  status: "paid" | "failed" | "refunded";
  refunded: boolean;
};

export type PredictsDayStepSlice = {
  matured: number;
  count: number;
  usdCents: number;
};

/** Atomic daily cohort totals, serialized once from server to client for instant regrouping/modeling. */
export type PredictsDaySlice = {
  day: string;
  trials: number;
  trialRefunded: number;
  trialUsdCents: number;
  upsells: number;
  upsellRefunded: number;
  upsellUsdCents: number;
  steps: [
    PredictsDayStepSlice,
    PredictsDayStepSlice,
    PredictsDayStepSlice,
    PredictsDayStepSlice,
    PredictsDayStepSlice,
    PredictsDayStepSlice,
  ];
  extraRenewalCount: number;
  extraRenewalUsdCents: number;
  renewalRefunded: number;
  renewalFailed: number;
  currencies: string[];
};

export type PredictsDailySpend = {
  day: string;
  usdCents: number | null; // null only if stored currency has no FX rate
};

export type PredictsDataset = {
  slices: PredictsDaySlice[];
  dailySpend: PredictsDailySpend[];
  skippedCurrencies: string[];
  usdPerEur: number;
  usdPerJpy: number;
  trialDays: number;
  asOfDay: string;
  rangeFrom: string;
  rangeTo: string;
  flow: string;
  spendLastSyncedAt: string | null;
  spendDaysSynced: number;
  spendDaysTotal: number;
  metaStatusMessage: string | null;
};

export type PredictsStepMetrics = {
  step: PredictsStepNumber;
  matured: number;
  maturedPct: number;
  actualCount: number;
  actualUsdCents: number;
  actualPctOfTrials: number | null;
  actualMaturedConvPct: number | null; // matured > 0 ? actualCount / matured * 100
  actualPctOfR1: number | null; // step >= 2
  actualRevPctOfR1: number | null; // step >= 2
  planPctOfR1: number | null; // step >= 2
  planCount: number | null; // step >= 2
  planUsdCents: number | null; // step >= 2
  deltaCount: number | null; // actual - plan
  deltaUsdCents: number | null; // actual - plan
  deltaPctPoints: number | null; // actualPctOfR1 - planPctOfR1
  forecastCount: number; // matured ? actual : max(actual, plan)
  forecastUsdCents: number; // matured ? actual : max(actual, plan)
  status: "matured" | "partial" | "pending";
};

export type PredictsHorizonMetrics = {
  month: PredictsStepNumber;
  cumFactRevUsdCents: number;
  cumPlanRevUsdCents: number;
  cumForecastRevUsdCents: number;
  cumFactProfitUsdCents: number | null;
  cumPlanProfitUsdCents: number | null;
  cumForecastProfitUsdCents: number | null;
  cumFactRoasPct: number | null;
  cumPlanRoasPct: number | null;
  cumForecastRoasPct: number | null;
};

export type PredictsRow = {
  key: string;
  label: string;
  fromDay: string;
  toDay: string;
  spendUsdCents: number | null;
  spendFeeUsdCents: number | null;
  spendWithFeeUsdCents: number | null;
  spendDaysSynced: number;
  spendDaysTotal: number;
  spendComplete: boolean;
  trials: number;
  trialRefunded: number;
  trialUsdCents: number;
  costPerTrialUsdCents: number | null;
  upsells: number;
  upsellRefunded: number;
  upsellConvPct: number | null;
  upsellUsdCents: number;
  costPerR1UsdCents: number | null;
  r1ConvPct: number | null;
  r1MaturedConvPct: number | null;
  steps: Record<PredictsStepNumber, PredictsStepMetrics>;
  extraRenewalCount: number;
  extraRenewalUsdCents: number;
  renewalRefunded: number;
  renewalFailed: number;
  horizons: PredictsHorizonMetrics[];
  factTotalUsdCents: number;
  planTotalUsdCents: number;
  forecastTotalUsdCents: number;
  factProfitUsdCents: number | null;
  planProfitUsdCents: number | null;
  forecastProfitUsdCents: number | null;
  factRoasPct: number | null;
  planRoasPct: number | null;
  forecastRoasPct: number | null;
  spendToFactRevPct: number | null;
  spendToForecastRevPct: number | null;
  ltvFactUsdCents: number;
  ltvForecastUsdCents: number;
  factPaybackMonth: number | null;
  planPaybackMonth: number | null;
  forecastPaybackMonth: number | null;
  currencies: string[];
};

const RU_MONTHS_LONG = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

function parseDayMs(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

function formatDayMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDaysKey(day: string, delta: number): string {
  return formatDayMs(parseDayMs(day) + delta * DAY_MS);
}

export function daysBetweenInclusive(from: string, to: string): number {
  const diff = parseDayMs(to) - parseDayMs(from);
  if (!Number.isFinite(diff) || diff < 0) return 0;
  return Math.floor(diff / DAY_MS) + 1;
}

export function enumerateDays(from: string, to: string): string[] {
  const start = parseDayMs(from);
  const end = parseDayMs(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return [];
  const out: string[] = [];
  for (let ms = start; ms <= end; ms += DAY_MS) out.push(formatDayMs(ms));
  return out;
}

/** Splits an arbitrary inclusive YYYY-MM-DD range into contiguous chunks of at most `maxDays` days. */
export function splitDateRangeIntoChunks(
  from: string,
  to: string,
  maxDays = 90,
): { from: string; to: string }[] {
  const start = parseDayMs(from);
  const end = parseDayMs(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || maxDays < 1) return [];
  const chunks: { from: string; to: string }[] = [];
  for (let cursor = start; cursor <= end; ) {
    const stop = Math.min(end, cursor + (maxDays - 1) * DAY_MS);
    chunks.push({ from: formatDayMs(cursor), to: formatDayMs(stop) });
    cursor = stop + DAY_MS;
  }
  return chunks;
}

export function monthKey(day: string): string {
  return day.slice(0, 7);
}

export function monthEndKey(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m, 0));
  return dt.toISOString().slice(0, 10);
}

export function monthLabelRu(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return `${RU_MONTHS_LONG[m - 1] ?? m} ${y}`;
}

function weekEndKey(start: string): string {
  return addDaysKey(start, 6);
}

export function periodKeyForDay(day: string, groupBy: PredictsGroupBy): string {
  if (groupBy === "month") return monthKey(day);
  if (groupBy === "week") return weekStartKey(day);
  return day;
}

export function periodLabel(key: string, groupBy: PredictsGroupBy | "total"): string {
  if (groupBy === "total") return "Итого";
  if (groupBy === "month") return monthLabelRu(key);
  if (groupBy === "day") return shortRuDay(key);
  return `${shortRuDay(key)} – ${shortRuDay(weekEndKey(key))}`;
}

export function periodBounds(key: string, groupBy: PredictsGroupBy): { fromDay: string; toDay: string } {
  if (groupBy === "month") return { fromDay: `${key}-01`, toDay: monthEndKey(key) };
  if (groupBy === "week") return { fromDay: key, toDay: weekEndKey(key) };
  return { fromDay: key, toDay: key };
}

function emptyStepSlice(): PredictsDayStepSlice {
  return { matured: 0, count: 0, usdCents: 0 };
}

function emptyDaySlice(day: string): PredictsDaySlice {
  return {
    day,
    trials: 0,
    trialRefunded: 0,
    trialUsdCents: 0,
    upsells: 0,
    upsellRefunded: 0,
    upsellUsdCents: 0,
    steps: [
      emptyStepSlice(),
      emptyStepSlice(),
      emptyStepSlice(),
      emptyStepSlice(),
      emptyStepSlice(),
      emptyStepSlice(),
    ],
    extraRenewalCount: 0,
    extraRenewalUsdCents: 0,
    renewalRefunded: 0,
    renewalFailed: 0,
    currencies: [],
  };
}

function addCurrency(list: string[], code: string) {
  const upper = code.toUpperCase();
  if (upper && !list.includes(upper)) list.push(upper);
}

/** Finds the latest trial checkout for a user whose createdAtMs <= targetMs. */
function latestPriorTrialId(refs: PredictsUserTrialRef[] | undefined, targetMs: number): string | null {
  if (!refs?.length) return null;
  let winner: string | null = null;
  for (const ref of refs) {
    if (ref.createdAtMs <= targetMs) winner = ref.id;
    else break;
  }
  return winner;
}

/**
 * Builds atomic daily cohort slices respecting the `asOfMs` snapshot cutoff.
 * Trials acquired before `asOfMs` carry only upsells and renewals completed before `asOfMs`.
 */
export function buildPredictsDailySlices(input: {
  trials: PredictsTrialInput[];
  allUserTrials: PredictsUserTrialRef[];
  upsells: PredictsUpsellInput[];
  renewals: PredictsRenewalInput[];
  toUsdCents: (amountMinor: number, currency: string) => number | null;
  asOfMs: number;
  trialDays: number;
}): { slices: PredictsDaySlice[]; skippedCurrencies: string[] } {
  const { trials, allUserTrials, upsells, renewals, toUsdCents, asOfMs, trialDays } = input;
  const skipped = new Set<string>();
  const sliceMap = new Map<string, PredictsDaySlice>();
  const sliceForTrial = new Map<string, PredictsDaySlice>();

  const getSlice = (day: string) => {
    let slice = sliceMap.get(day);
    if (!slice) {
      slice = emptyDaySlice(day);
      sliceMap.set(day, slice);
    }
    return slice;
  };

  const cutoffsMs = PREDICTS_STEPS.map((k) => asOfMs - (trialDays + (k - 1) * CYCLE_DAYS) * DAY_MS);

  for (const trial of trials) {
    if (trial.createdAtMs >= asOfMs) continue;
    const slice = getSlice(trial.day);
    sliceForTrial.set(trial.id, slice);

    slice.trials += 1;
    addCurrency(slice.currencies, trial.currency);
    if (trial.refunded) {
      slice.trialRefunded += 1;
    } else {
      const usd = toUsdCents(trial.amountCents, trial.currency);
      if (usd == null) skipped.add(trial.currency.toUpperCase());
      else slice.trialUsdCents += usd;
    }

    for (let i = 0; i < PREDICTS_STEPS.length; i++) {
      if (trial.createdAtMs <= cutoffsMs[i]!) slice.steps[i]!.matured += 1;
    }
  }

  // Chronological per-user trial index guarantees each upsell maps to at most one trial.
  const userTrialsMap = new Map<string, PredictsUserTrialRef[]>();
  for (const ref of allUserTrials) {
    if (ref.createdAtMs >= asOfMs) continue;
    let list = userTrialsMap.get(ref.userId);
    if (!list) {
      list = [];
      userTrialsMap.set(ref.userId, list);
    }
    list.push(ref);
  }
  for (const list of userTrialsMap.values()) {
    list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
  }

  for (const upsell of upsells) {
    if (upsell.createdAtMs >= asOfMs) continue;
    const ownerTrialId = latestPriorTrialId(userTrialsMap.get(upsell.userId), upsell.createdAtMs);
    if (!ownerTrialId) continue;
    const slice = sliceForTrial.get(ownerTrialId);
    if (!slice) continue;

    if (upsell.refunded) {
      slice.upsellRefunded += 1;
      continue;
    }
    slice.upsells += 1;
    addCurrency(slice.currencies, upsell.currency);
    const usd = toUsdCents(upsell.amountCents, upsell.currency);
    if (usd == null) skipped.add(upsell.currency.toUpperCase());
    else slice.upsellUsdCents += usd;
  }

  // Renewals grouped by trial checkout and sorted chronologically: index 0..5 -> R1..R6, >=6 -> R7+.
  const paidByTrial = new Map<string, PredictsRenewalInput[]>();
  for (const ren of renewals) {
    if (ren.paidAtMs >= asOfMs) continue;
    const slice = sliceForTrial.get(ren.checkoutId);
    if (!slice) continue;
    if (ren.status === "failed") {
      slice.renewalFailed += 1;
      continue;
    }
    if (ren.status === "refunded" || ren.refunded) {
      slice.renewalRefunded += 1;
      continue;
    }
    let list = paidByTrial.get(ren.checkoutId);
    if (!list) paidByTrial.set(ren.checkoutId, (list = []));
    list.push(ren);
  }

  for (const [checkoutId, list] of paidByTrial) {
    const slice = sliceForTrial.get(checkoutId)!;
    list.sort((a, b) => a.paidAtMs - b.paidAtMs || a.id.localeCompare(b.id));
    list.forEach((ren, idx) => {
      addCurrency(slice.currencies, ren.currency);
      const usd = toUsdCents(ren.amountCents, ren.currency);
      if (usd == null) skipped.add(ren.currency.toUpperCase());
      if (idx < 6) {
        slice.steps[idx]!.count += 1;
        if (usd != null) slice.steps[idx]!.usdCents += usd;
      } else {
        slice.extraRenewalCount += 1;
        if (usd != null) slice.extraRenewalUsdCents += usd;
      }
    });
  }

  for (const slice of sliceMap.values()) slice.currencies.sort();
  return {
    slices: [...sliceMap.values()].sort((a, b) => a.day.localeCompare(b.day)),
    skippedCurrencies: [...skipped].sort(),
  };
}

function retentionKeyFor(step: PredictsStepNumber): PredictsRetentionKey | null {
  if (step === 1) return null;
  return `r${step}` as PredictsRetentionKey;
}

function pct(num: number, den: number): number | null {
  return den > 0 ? (num / den) * 100 : null;
}

function buildRowFromBucket(params: {
  key: string;
  label: string;
  fromDay: string;
  toDay: string;
  slices: PredictsDaySlice[];
  spendUsdCents: number | null;
  spendDaysSynced: number;
  spendDaysTotal: number;
  assumptions: PredictsAssumptions;
}): PredictsRow {
  const { key, label, fromDay, toDay, slices, spendUsdCents, spendDaysSynced, spendDaysTotal, assumptions } = params;

  let trials = 0;
  let trialRefunded = 0;
  let trialUsdCents = 0;
  let upsells = 0;
  let upsellRefunded = 0;
  let upsellUsdCents = 0;
  const rawSteps: PredictsDayStepSlice[] = [
    emptyStepSlice(),
    emptyStepSlice(),
    emptyStepSlice(),
    emptyStepSlice(),
    emptyStepSlice(),
    emptyStepSlice(),
  ];
  let extraRenewalCount = 0;
  let extraRenewalUsdCents = 0;
  let renewalRefunded = 0;
  let renewalFailed = 0;
  const currencies = new Set<string>();

  for (const s of slices) {
    trials += s.trials;
    trialRefunded += s.trialRefunded;
    trialUsdCents += s.trialUsdCents;
    upsells += s.upsells;
    upsellRefunded += s.upsellRefunded;
    upsellUsdCents += s.upsellUsdCents;
    for (let i = 0; i < 6; i++) {
      rawSteps[i]!.matured += s.steps[i]!.matured;
      rawSteps[i]!.count += s.steps[i]!.count;
      rawSteps[i]!.usdCents += s.steps[i]!.usdCents;
    }
    extraRenewalCount += s.extraRenewalCount;
    extraRenewalUsdCents += s.extraRenewalUsdCents;
    renewalRefunded += s.renewalRefunded;
    renewalFailed += s.renewalFailed;
    for (const c of s.currencies) currencies.add(c);
  }

  const feePct = Number.isFinite(assumptions.cardFeePct) ? Math.max(0, assumptions.cardFeePct) : 0;
  const spendWithFeeUsdCents =
    spendUsdCents === null ? null : Math.round(spendUsdCents * (1 + feePct / 100));
  const spendFeeUsdCents =
    spendWithFeeUsdCents === null || spendUsdCents === null ? null : spendWithFeeUsdCents - spendUsdCents;

  const r1Raw = rawSteps[0]!;
  const steps = {} as Record<PredictsStepNumber, PredictsStepMetrics>;

  for (const step of PREDICTS_STEPS) {
    const raw = rawSteps[step - 1]!;
    const maturedPct = trials > 0 ? (raw.matured / trials) * 100 : 0;
    const status: PredictsStepMetrics["status"] =
      maturedPct >= 99 ? "matured" : maturedPct > 0 ? "partial" : "pending";
    const rKey = retentionKeyFor(step);
    const planPctRaw = rKey ? assumptions.retentionPct[rKey] : null;
    const planPctOfR1 = planPctRaw === null ? null : Math.max(0, planPctRaw);
    const planCount =
      planPctOfR1 === null ? null : r1Raw.count > 0 ? (r1Raw.count * planPctOfR1) / 100 : 0;
    const planUsdCents =
      planPctOfR1 === null ? null : r1Raw.usdCents > 0 ? Math.round((r1Raw.usdCents * planPctOfR1) / 100) : 0;
    const actualPctOfR1 = step >= 2 ? pct(raw.count, r1Raw.count) : null;
    const actualRevPctOfR1 = step >= 2 ? pct(raw.usdCents, r1Raw.usdCents) : null;
    const deltaCount = planCount === null ? null : raw.count - planCount;
    const deltaUsdCents = planUsdCents === null ? null : raw.usdCents - planUsdCents;
    const deltaPctPoints =
      planPctOfR1 === null || actualPctOfR1 === null ? null : actualPctOfR1 - planPctOfR1;

    // Hybrid forecast: matured steps use actual; still-accruing/future steps never drop below cash already collected.
    const forecastCount =
      step === 1
        ? raw.count
        : status === "matured"
          ? raw.count
          : Math.max(raw.count, planCount ?? 0);
    const forecastUsdCents =
      step === 1
        ? raw.usdCents
        : status === "matured"
          ? raw.usdCents
          : Math.max(raw.usdCents, planUsdCents ?? 0);

    steps[step] = {
      step,
      matured: raw.matured,
      maturedPct,
      actualCount: raw.count,
      actualUsdCents: raw.usdCents,
      actualPctOfTrials: pct(raw.count, trials),
      actualMaturedConvPct: pct(raw.count, raw.matured),
      actualPctOfR1,
      actualRevPctOfR1,
      planPctOfR1,
      planCount,
      planUsdCents,
      deltaCount,
      deltaUsdCents,
      deltaPctPoints,
      forecastCount,
      forecastUsdCents,
      status,
    };
  }

  const baseRev = trialUsdCents + upsellUsdCents;
  let cumFact = baseRev;
  let cumPlan = baseRev;
  let cumForecast = baseRev;
  let factPaybackMonth: number | null = null;
  let planPaybackMonth: number | null = null;
  let forecastPaybackMonth: number | null = null;

  const horizons: PredictsHorizonMetrics[] = PREDICTS_STEPS.map((month) => {
    const st = steps[month];
    cumFact += st.actualUsdCents;
    cumPlan += month === 1 ? st.actualUsdCents : (st.planUsdCents ?? 0);
    cumForecast += st.forecastUsdCents;

    const cumFactProfitUsdCents = spendWithFeeUsdCents === null ? null : cumFact - spendWithFeeUsdCents;
    const cumPlanProfitUsdCents = spendWithFeeUsdCents === null ? null : cumPlan - spendWithFeeUsdCents;
    const cumForecastProfitUsdCents = spendWithFeeUsdCents === null ? null : cumForecast - spendWithFeeUsdCents;

    if (factPaybackMonth === null && cumFactProfitUsdCents !== null && cumFactProfitUsdCents >= 0) {
      factPaybackMonth = month;
    }
    if (planPaybackMonth === null && cumPlanProfitUsdCents !== null && cumPlanProfitUsdCents >= 0) {
      planPaybackMonth = month;
    }
    if (forecastPaybackMonth === null && cumForecastProfitUsdCents !== null && cumForecastProfitUsdCents >= 0) {
      forecastPaybackMonth = month;
    }

    return {
      month,
      cumFactRevUsdCents: cumFact,
      cumPlanRevUsdCents: cumPlan,
      cumForecastRevUsdCents: cumForecast,
      cumFactProfitUsdCents,
      cumPlanProfitUsdCents,
      cumForecastProfitUsdCents,
      cumFactRoasPct:
        spendWithFeeUsdCents !== null && spendWithFeeUsdCents > 0
          ? (cumFact / spendWithFeeUsdCents) * 100
          : null,
      cumPlanRoasPct:
        spendWithFeeUsdCents !== null && spendWithFeeUsdCents > 0
          ? (cumPlan / spendWithFeeUsdCents) * 100
          : null,
      cumForecastRoasPct:
        spendWithFeeUsdCents !== null && spendWithFeeUsdCents > 0
          ? (cumForecast / spendWithFeeUsdCents) * 100
          : null,
    };
  });

  const factTotalUsdCents = cumFact + extraRenewalUsdCents;
  const planTotalUsdCents = cumPlan;
  const forecastTotalUsdCents = cumForecast + extraRenewalUsdCents;

  const factProfitUsdCents =
    spendWithFeeUsdCents === null ? null : factTotalUsdCents - spendWithFeeUsdCents;
  const planProfitUsdCents =
    spendWithFeeUsdCents === null ? null : planTotalUsdCents - spendWithFeeUsdCents;
  const forecastProfitUsdCents =
    spendWithFeeUsdCents === null ? null : forecastTotalUsdCents - spendWithFeeUsdCents;

  const positiveSpend = spendWithFeeUsdCents !== null && spendWithFeeUsdCents > 0;

  return {
    key,
    label,
    fromDay,
    toDay,
    spendUsdCents,
    spendFeeUsdCents,
    spendWithFeeUsdCents,
    spendDaysSynced,
    spendDaysTotal,
    spendComplete: spendDaysTotal > 0 && spendDaysSynced >= spendDaysTotal,
    trials,
    trialRefunded,
    trialUsdCents,
    costPerTrialUsdCents:
      spendWithFeeUsdCents !== null && trials > 0 ? Math.round(spendWithFeeUsdCents / trials) : null,
    upsells,
    upsellRefunded,
    upsellConvPct: pct(upsells, trials),
    upsellUsdCents,
    costPerR1UsdCents:
      spendWithFeeUsdCents !== null && r1Raw.count > 0 ? Math.round(spendWithFeeUsdCents / r1Raw.count) : null,
    r1ConvPct: pct(r1Raw.count, trials),
    r1MaturedConvPct: pct(r1Raw.count, r1Raw.matured),
    steps,
    extraRenewalCount,
    extraRenewalUsdCents,
    renewalRefunded,
    renewalFailed,
    horizons,
    factTotalUsdCents,
    planTotalUsdCents,
    forecastTotalUsdCents,
    factProfitUsdCents,
    planProfitUsdCents,
    forecastProfitUsdCents,
    factRoasPct: positiveSpend ? (factTotalUsdCents / spendWithFeeUsdCents) * 100 : null,
    planRoasPct: positiveSpend ? (planTotalUsdCents / spendWithFeeUsdCents) * 100 : null,
    forecastRoasPct: positiveSpend ? (forecastTotalUsdCents / spendWithFeeUsdCents) * 100 : null,
    spendToFactRevPct:
      spendWithFeeUsdCents !== null && factTotalUsdCents > 0
        ? (spendWithFeeUsdCents / factTotalUsdCents) * 100
        : null,
    spendToForecastRevPct:
      spendWithFeeUsdCents !== null && forecastTotalUsdCents > 0
        ? (spendWithFeeUsdCents / forecastTotalUsdCents) * 100
        : null,
    ltvFactUsdCents: trials > 0 ? Math.round(factTotalUsdCents / trials) : 0,
    ltvForecastUsdCents: trials > 0 ? Math.round(forecastTotalUsdCents / trials) : 0,
    factPaybackMonth,
    planPaybackMonth,
    forecastPaybackMonth,
    currencies: [...currencies].sort(),
  };
}

/** Groups daily cohort slices + stored daily spend into month/week/day rows plus a grand total. */
export function buildPredictsTable(
  dataset: Pick<PredictsDataset, "slices" | "dailySpend" | "rangeFrom" | "rangeTo">,
  groupBy: PredictsGroupBy,
  assumptions: PredictsAssumptions,
): { rows: PredictsRow[]; total: PredictsRow } {
  const buckets = new Map<string, PredictsDaySlice[]>();
  const spendBuckets = new Map<string, { total: number; syncedDays: number; hasKnown: boolean }>();
  const daysTotalByBucket = new Map<string, number>();

  for (const s of dataset.slices) {
    const key = periodKeyForDay(s.day, groupBy);
    let list = buckets.get(key);
    if (!list) buckets.set(key, (list = []));
    list.push(s);
  }

  for (const sp of dataset.dailySpend) {
    const key = periodKeyForDay(sp.day, groupBy);
    let entry = spendBuckets.get(key);
    if (!entry) spendBuckets.set(key, (entry = { total: 0, syncedDays: 0, hasKnown: false }));
    entry.syncedDays += 1;
    if (sp.usdCents !== null) {
      entry.total += sp.usdCents;
      entry.hasKnown = true;
    }
  }

  const allKeys = new Set<string>([...buckets.keys(), ...spendBuckets.keys()]);

  if (dataset.rangeFrom && dataset.rangeTo) {
    for (const day of enumerateDays(dataset.rangeFrom, dataset.rangeTo)) {
      const key = periodKeyForDay(day, groupBy);
      daysTotalByBucket.set(key, (daysTotalByBucket.get(key) ?? 0) + 1);
    }
  }

  const sortedKeys = [...allKeys].sort((a, b) => b.localeCompare(a)); // newest period first
  const rows = sortedKeys.map((key) => {
    const natural = periodBounds(key, groupBy);
    const fromDay = dataset.rangeFrom && natural.fromDay < dataset.rangeFrom ? dataset.rangeFrom : natural.fromDay;
    const toDay = dataset.rangeTo && natural.toDay > dataset.rangeTo ? dataset.rangeTo : natural.toDay;
    const sp = spendBuckets.get(key);
    const expected = daysTotalByBucket.get(key) ?? daysBetweenInclusive(fromDay, toDay);
    return buildRowFromBucket({
      key,
      label: periodLabel(key, groupBy),
      fromDay,
      toDay,
      slices: buckets.get(key) ?? [],
      spendUsdCents: sp?.hasKnown ? sp.total : null,
      spendDaysSynced: sp?.syncedDays ?? 0,
      spendDaysTotal: expected,
      assumptions,
    });
  });

  // Grand total aggregates raw slices and spend directly so ratios and forecast match strictly.
  let totalSpend = 0;
  let totalSynced = 0;
  let totalHasKnown = false;
  for (const sp of dataset.dailySpend) {
    totalSynced += 1;
    if (sp.usdCents !== null) {
      totalSpend += sp.usdCents;
      totalHasKnown = true;
    }
  }
  const totalDaysExpected =
    dataset.rangeFrom && dataset.rangeTo
      ? daysBetweenInclusive(dataset.rangeFrom, dataset.rangeTo)
      : totalSynced;

  const total = buildRowFromBucket({
    key: "TOTAL",
    label: `Итого (${rows.length})`,
    fromDay: dataset.rangeFrom,
    toDay: dataset.rangeTo,
    slices: dataset.slices,
    spendUsdCents: totalHasKnown ? totalSpend : null,
    spendDaysSynced: totalSynced,
    spendDaysTotal: totalDaysExpected,
    assumptions,
  });

  return { rows, total };
}

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function fmtUsdPlain(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2);
}

function fmtPctPlain(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  return value.toFixed(2);
}

/** UTF-8 semicolon-delimited CSV ready for Russian-locale Excel. */
export function buildPredictsCsv(
  rows: PredictsRow[],
  total: PredictsRow,
  assumptions: PredictsAssumptions,
  asOfDay: string,
): string {
  const header = [
    "Период",
    "С даты",
    "По дату",
    "По состоянию на",
    "Спенд Meta, USD",
    `Спенд + комиссия ${assumptions.cardFeePct}%, USD`,
    "Триалы, шт",
    "Возвраты триалов, шт",
    "Цена 1-го триала, USD",
    "Выручка с триалов, USD",
    "Апселы, шт",
    "Конверсия из триала в апсел, %",
    "Выручка с апселов, USD",
    "1-е подписки, шт",
    "Цена 1-й подписки, USD",
    "Конверсия из триала в 1-ю подписку, %",
    "Конверсия в 1-ю подписку (созревшие), %",
    "Выручка с 1-х подписок, USD",
    "2-я подписка факт, шт",
    "2-я подписка факт, USD",
    `2-я подписка план (${assumptions.retentionPct.r2}%), USD`,
    "2-я подписка отклонение, USD",
    "3-я подписка факт, шт",
    "3-я подписка факт, USD",
    `3-я подписка план (${assumptions.retentionPct.r3}%), USD`,
    "3-я подписка отклонение, USD",
    "4-я подписка факт, шт",
    "4-я подписка факт, USD",
    `4-я подписка план (${assumptions.retentionPct.r4}%), USD`,
    "4-я подписка отклонение, USD",
    "5-я подписка факт, шт",
    "5-я подписка факт, USD",
    `5-я подписка план (${assumptions.retentionPct.r5}%), USD`,
    "5-я подписка отклонение, USD",
    "6-я подписка факт, шт",
    "6-я подписка факт, USD",
    `6-я подписка план (${assumptions.retentionPct.r6}%), USD`,
    "6-я подписка отклонение, USD",
    "7-я подписка и далее, USD",
    "Итого фактическая выручка, USD",
    "Итого плановая выручка, USD",
    "Итого прогнозная выручка, USD",
    "Прибыль факт, USD",
    "Прибыль прогноз, USD",
    "Окупаемость (ROAS) факт, %",
    "Окупаемость (ROAS) прогноз, %",
    "Спенд / Выручка факт, %",
  ];

  const rowLine = (r: PredictsRow) =>
    [
      r.label,
      r.fromDay,
      r.toDay,
      asOfDay,
      fmtUsdPlain(r.spendUsdCents),
      fmtUsdPlain(r.spendWithFeeUsdCents),
      r.trials,
      r.trialRefunded,
      fmtUsdPlain(r.costPerTrialUsdCents),
      fmtUsdPlain(r.trialUsdCents),
      r.upsells,
      fmtPctPlain(r.upsellConvPct),
      fmtUsdPlain(r.upsellUsdCents),
      r.steps[1].actualCount,
      fmtUsdPlain(r.costPerR1UsdCents),
      fmtPctPlain(r.r1ConvPct),
      fmtPctPlain(r.r1MaturedConvPct),
      fmtUsdPlain(r.steps[1].actualUsdCents),
      r.steps[2].actualCount,
      fmtUsdPlain(r.steps[2].actualUsdCents),
      fmtUsdPlain(r.steps[2].planUsdCents),
      fmtUsdPlain(r.steps[2].deltaUsdCents),
      r.steps[3].actualCount,
      fmtUsdPlain(r.steps[3].actualUsdCents),
      fmtUsdPlain(r.steps[3].planUsdCents),
      fmtUsdPlain(r.steps[3].deltaUsdCents),
      r.steps[4].actualCount,
      fmtUsdPlain(r.steps[4].actualUsdCents),
      fmtUsdPlain(r.steps[4].planUsdCents),
      fmtUsdPlain(r.steps[4].deltaUsdCents),
      r.steps[5].actualCount,
      fmtUsdPlain(r.steps[5].actualUsdCents),
      fmtUsdPlain(r.steps[5].planUsdCents),
      fmtUsdPlain(r.steps[5].deltaUsdCents),
      r.steps[6].actualCount,
      fmtUsdPlain(r.steps[6].actualUsdCents),
      fmtUsdPlain(r.steps[6].planUsdCents),
      fmtUsdPlain(r.steps[6].deltaUsdCents),
      fmtUsdPlain(r.extraRenewalUsdCents),
      fmtUsdPlain(r.factTotalUsdCents),
      fmtUsdPlain(r.planTotalUsdCents),
      fmtUsdPlain(r.forecastTotalUsdCents),
      fmtUsdPlain(r.factProfitUsdCents),
      fmtUsdPlain(r.forecastProfitUsdCents),
      fmtPctPlain(r.factRoasPct),
      fmtPctPlain(r.forecastRoasPct),
      fmtPctPlain(r.spendToFactRevPct),
    ]
      .map(csvCell)
      .join(";");

  const lines = [header.map(csvCell).join(";")];
  for (const r of rows) lines.push(rowLine(r));
  lines.push(rowLine(total));
  return lines.join("\r\n");
}
