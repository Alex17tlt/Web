/**
 * Pure cohort revenue calculations (no DB or Next imports so node --test can run them directly).
 *
 * One paid trial checkout (`kind = "subscription"`, `amountCents > 0`) is one cohort unit.
 * Every payment earned by that unit — trial, upsells (matched by userId to the latest prior trial),
 * and subscription renewals — rolls back to the trial's acquisition day and country.
 */

export type CohortGroupBy = "country" | "day" | "week";

export type CohortTrialInput = {
  id: string;
  userId: string | null;
  email: string;
  funnelSessionId: string | null;
  country: string;
  /** YYYY-MM-DD in UTC+3 */
  day: string;
  createdAtMs: number;
  amountCents: number;
  currency: string;
  refunded?: boolean;
};

export type CohortUserTrialRef = {
  id: string;
  userId: string;
  createdAtMs: number;
};

export type CohortUpsellInput = {
  id: string;
  userId: string;
  createdAtMs: number;
  amountCents: number;
  currency: string;
  refunded: boolean;
};

export type CohortRenewalInput = {
  id: string;
  checkoutId: string;
  paidAtMs: number;
  amountCents: number;
  currency: string;
  status: "paid" | "failed" | "refunded";
  refunded: boolean;
};

export type CohortSubInput = {
  checkoutId: string;
  status: "trialing" | "active" | "canceling" | "canceled" | "past_due";
  paymentFailCode: string | null;
};

export type CohortTrialDeclineInput = {
  country: string;
  day: string;
  count: number;
};

/** Atomic (country, day) slice returned to the client so grouping switches are instant. */
export type CohortSlice = {
  country: string;
  day: string;
  trials: number;
  trialUsdCents: number;
  trialDeclined: number;
  upsellCount: number;
  upsellUsdCents: number;
  upsellRefunded: number;
  upsellDeclined: number;
  r1Matured: number;
  r1Count: number;
  r1UsdCents: number;
  r2Matured: number;
  r2Count: number;
  r2UsdCents: number;
  renewalRefunded: number;
  renewalDeclined: number;
  canceled: number;
  activeTrialing: number;
  pastDue: number;
  /** Map of decline_code -> count from past_due subscriptions in this slice. */
  declineCodes: Record<string, number>;
  currencies: string[];
  minAgeDays: number;
  maxAgeDays: number;
};

export type CohortAggregated = {
  key: string;
  label: string;
  code: string;
  trials: number;
  trialUsdCents: number;
  trialDeclined: number;
  upsellCount: number;
  upsellTakeRate: number | null;
  upsellUsdCents: number;
  upsellRefunded: number;
  upsellDeclined: number;
  r1Matured: number;
  r1Count: number;
  r1Rate: number | null;
  r1UsdCents: number;
  r1MatPct: number;
  r2Matured: number;
  r2Count: number;
  r2UsdCents: number;
  r2MatPct: number;
  renewalUsdCents: number;
  renewalRefunded: number;
  renewalDeclined: number;
  refunds: number;
  cohortDeclines: number;
  canceled: number;
  cancelRate: number | null;
  activeTrialing: number;
  pastDue: number;
  totalUsdCents: number;
  ltvUsdCents: number;
  declineCodes: Record<string, number>;
  currencies: string[];
  minAgeDays: number;
  maxAgeDays: number;
};

export type CohortReport = {
  slices: CohortSlice[];
  countryNames: Record<string, string>;
  skippedCurrencies: string[];
  usdPerEur: number;
  usdPerJpy: number;
  trialDays: number;
  r2Days: number;
  asOfDay: string;
};

const DAY_MS = 86_400_000;

function emptySlice(country: string, day: string, ageDays: number): CohortSlice {
  return {
    country,
    day,
    trials: 0,
    trialUsdCents: 0,
    trialDeclined: 0,
    upsellCount: 0,
    upsellUsdCents: 0,
    upsellRefunded: 0,
    upsellDeclined: 0,
    r1Matured: 0,
    r1Count: 0,
    r1UsdCents: 0,
    r2Matured: 0,
    r2Count: 0,
    r2UsdCents: 0,
    renewalRefunded: 0,
    renewalDeclined: 0,
    canceled: 0,
    activeTrialing: 0,
    pastDue: 0,
    declineCodes: {},
    currencies: [],
    minAgeDays: ageDays,
    maxAgeDays: ageDays,
  };
}

function addCurrency(list: string[], code: string) {
  const upper = code.toUpperCase();
  if (upper && !list.includes(upper)) list.push(upper);
}

/**
 * Finds the latest trial checkout for a user whose createdAtMs <= targetMs.
 * Expects `refs` sorted ascending by createdAtMs.
 */
function latestPriorTrialId(refs: CohortUserTrialRef[] | undefined, targetMs: number): string | null {
  if (!refs?.length) return null;
  let winner: string | null = null;
  for (const ref of refs) {
    if (ref.createdAtMs <= targetMs) winner = ref.id;
    else break;
  }
  return winner;
}

export function buildCohortSlices(input: {
  trials: CohortTrialInput[];
  /** All paid trial checkouts for users appearing in `trials` (may include trials outside the range). */
  allUserTrials: CohortUserTrialRef[];
  upsells: CohortUpsellInput[];
  renewals: CohortRenewalInput[];
  subs: CohortSubInput[];
  /** Session IDs that triggered `upsell_declined`. */
  upsellDeclinedSessions: Iterable<string>;
  trialDeclines: CohortTrialDeclineInput[];
  toUsdCents: (amountMinor: number, currency: string) => number | null;
  nowMs: number;
  trialDays: number;
  /** Days from trial purchase until 2nd renewal window (default trialDays + 30). */
  r2Days?: number;
}): { slices: CohortSlice[]; skippedCurrencies: string[] } {
  const {
    trials,
    allUserTrials,
    upsells,
    renewals,
    subs,
    upsellDeclinedSessions,
    trialDeclines,
    toUsdCents,
    nowMs,
    trialDays,
  } = input;
  const r2Days = input.r2Days ?? trialDays + 30;
  const r1CutoffMs = nowMs - trialDays * DAY_MS;
  const r2CutoffMs = nowMs - r2Days * DAY_MS;

  const skipped = new Set<string>();
  const sliceMap = new Map<string, CohortSlice>();
  const trialById = new Map<string, CohortTrialInput>();
  const sliceForTrial = new Map<string, CohortSlice>();

  const getSlice = (country: string, day: string, ageDays: number) => {
    const key = `${country}|${day}`;
    let slice = sliceMap.get(key);
    if (!slice) {
      slice = emptySlice(country, day, ageDays);
      sliceMap.set(key, slice);
    } else {
      if (ageDays < slice.minAgeDays) slice.minAgeDays = ageDays;
      if (ageDays > slice.maxAgeDays) slice.maxAgeDays = ageDays;
    }
    return slice;
  };

  const declinedSet = new Set(upsellDeclinedSessions);

  // 1. Register trials
  for (const trial of trials) {
    const ageDays = Math.max(0, Math.floor((nowMs - trial.createdAtMs) / DAY_MS));
    const slice = getSlice(trial.country, trial.day, ageDays);
    trialById.set(trial.id, trial);
    sliceForTrial.set(trial.id, slice);

    slice.trials += 1;
    addCurrency(slice.currencies, trial.currency);
    if (!trial.refunded) {
      const usd = toUsdCents(trial.amountCents, trial.currency);
      if (usd == null) skipped.add(trial.currency.toUpperCase());
      else slice.trialUsdCents += usd;
    }

    if (trial.createdAtMs <= r1CutoffMs) slice.r1Matured += 1;
    if (trial.createdAtMs <= r2CutoffMs) slice.r2Matured += 1;
    if (trial.funnelSessionId && declinedSet.has(trial.funnelSessionId)) {
      slice.upsellDeclined += 1;
      // Avoid double counting if two trials share the same session id.
      declinedSet.delete(trial.funnelSessionId);
    }
  }

  // 2. Index all user trials chronologically so each upsell maps to exactly one trial (no double count).
  const userTrialsMap = new Map<string, CohortUserTrialRef[]>();
  for (const ref of allUserTrials) {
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
    const ownerTrialId = latestPriorTrialId(userTrialsMap.get(upsell.userId), upsell.createdAtMs);
    if (!ownerTrialId) continue;
    const slice = sliceForTrial.get(ownerTrialId);
    if (!slice) continue; // Belongs to a newer trial outside the selected cohort range.

    if (upsell.refunded) {
      slice.upsellRefunded += 1;
      continue;
    }
    slice.upsellCount += 1;
    addCurrency(slice.currencies, upsell.currency);
    const usd = toUsdCents(upsell.amountCents, upsell.currency);
    if (usd == null) skipped.add(upsell.currency.toUpperCase());
    else slice.upsellUsdCents += usd;
  }

  // 3. Renewals: group per trial checkout; sort paid renewals chronologically -> index 0 is R1, index >= 1 is R2+.
  const paidRenewalsByTrial = new Map<string, CohortRenewalInput[]>();
  for (const ren of renewals) {
    const slice = sliceForTrial.get(ren.checkoutId);
    if (!slice) continue;
    if (ren.status === "failed") {
      slice.renewalDeclined += 1;
      continue;
    }
    if (ren.status === "refunded" || ren.refunded) {
      slice.renewalRefunded += 1;
      continue;
    }
    let list = paidRenewalsByTrial.get(ren.checkoutId);
    if (!list) {
      list = [];
      paidRenewalsByTrial.set(ren.checkoutId, list);
    }
    list.push(ren);
  }

  for (const [checkoutId, list] of paidRenewalsByTrial.entries()) {
    const slice = sliceForTrial.get(checkoutId);
    if (!slice) continue;
    list.sort((a, b) => a.paidAtMs - b.paidAtMs || a.id.localeCompare(b.id));
    list.forEach((ren, idx) => {
      addCurrency(slice.currencies, ren.currency);
      const usd = toUsdCents(ren.amountCents, ren.currency);
      if (usd == null) {
        skipped.add(ren.currency.toUpperCase());
      }
      if (idx === 0) {
        slice.r1Count += 1;
        if (usd != null) slice.r1UsdCents += usd;
      } else {
        slice.r2Count += 1;
        if (usd != null) slice.r2UsdCents += usd;
      }
    });
  }

  // 4. Subscription statuses (deduped per trial checkout: worst/latest state wins cleanly).
  const subsByTrial = new Map<string, CohortSubInput[]>();
  for (const sub of subs) {
    if (!sliceForTrial.has(sub.checkoutId)) continue;
    let list = subsByTrial.get(sub.checkoutId);
    if (!list) {
      list = [];
      subsByTrial.set(sub.checkoutId, list);
    }
    list.push(sub);
  }
  for (const [checkoutId, list] of subsByTrial.entries()) {
    const slice = sliceForTrial.get(checkoutId);
    if (!slice) continue;
    if (list.some((s) => s.status === "canceled" || s.status === "canceling")) slice.canceled += 1;
    else if (list.some((s) => s.status === "past_due")) slice.pastDue += 1;
    else if (list.some((s) => s.status === "trialing")) slice.activeTrialing += 1;
    for (const sub of list) {
      if (sub.status === "past_due" && sub.paymentFailCode) {
        slice.declineCodes[sub.paymentFailCode] = (slice.declineCodes[sub.paymentFailCode] ?? 0) + 1;
      }
    }
  }

  // 5. Anonymous trial declines from funnel_events (only attach to slices matching cohort dates/countries).
  for (const dec of trialDeclines) {
    if (dec.count <= 0) continue;
    const key = `${dec.country}|${dec.day}`;
    const existing = sliceMap.get(key);
    if (existing) {
      existing.trialDeclined += dec.count;
    } else {
      // Include days/countries that had trial declines even with 0 paid trials so declines are not hidden.
      const dayStartMs = Date.parse(`${dec.day}T00:00:00Z`) - 3 * 3_600_000;
      const ageDays = Number.isFinite(dayStartMs) ? Math.max(0, Math.floor((nowMs - dayStartMs) / DAY_MS)) : 0;
      const slice = getSlice(dec.country, dec.day, ageDays);
      slice.trialDeclined += dec.count;
    }
  }

  for (const slice of sliceMap.values()) {
    slice.currencies.sort();
  }

  return {
    slices: [...sliceMap.values()].sort((a, b) => a.day.localeCompare(b.day) || a.country.localeCompare(b.country)),
    skippedCurrencies: [...skipped].sort(),
  };
}

/** Monday-first YYYY-MM-DD start of the week containing `day`. */
export function weekStartKey(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - dow);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

const RU_MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

export function shortRuDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return `${d} ${RU_MONTHS_SHORT[m - 1] ?? m}`;
}

function weekEndKey(start: string): string {
  const [y, m, d] = start.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 6));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function aggregateCohortSlices(
  slices: CohortSlice[],
  groupBy: CohortGroupBy | "total",
  countryNames: Record<string, string> = {},
): CohortAggregated[] {
  const buckets = new Map<string, CohortSlice[]>();
  for (const slice of slices) {
    const key =
      groupBy === "total"
        ? "TOTAL"
        : groupBy === "country"
          ? slice.country
          : groupBy === "day"
            ? slice.day
            : weekStartKey(slice.day);
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(slice);
  }

  return [...buckets.entries()].map(([key, list]) => {
    let trials = 0;
    let trialUsdCents = 0;
    let trialDeclined = 0;
    let upsellCount = 0;
    let upsellUsdCents = 0;
    let upsellRefunded = 0;
    let upsellDeclined = 0;
    let r1Matured = 0;
    let r1Count = 0;
    let r1UsdCents = 0;
    let r2Matured = 0;
    let r2Count = 0;
    let r2UsdCents = 0;
    let renewalRefunded = 0;
    let renewalDeclined = 0;
    let canceled = 0;
    let activeTrialing = 0;
    let pastDue = 0;
    let minAgeDays = Infinity;
    let maxAgeDays = -Infinity;
    const declineCodes: Record<string, number> = {};
    const currencySet = new Set<string>();

    for (const s of list) {
      trials += s.trials;
      trialUsdCents += s.trialUsdCents;
      trialDeclined += s.trialDeclined;
      upsellCount += s.upsellCount;
      upsellUsdCents += s.upsellUsdCents;
      upsellRefunded += s.upsellRefunded;
      upsellDeclined += s.upsellDeclined;
      r1Matured += s.r1Matured;
      r1Count += s.r1Count;
      r1UsdCents += s.r1UsdCents;
      r2Matured += s.r2Matured;
      r2Count += s.r2Count;
      r2UsdCents += s.r2UsdCents;
      renewalRefunded += s.renewalRefunded;
      renewalDeclined += s.renewalDeclined;
      canceled += s.canceled;
      activeTrialing += s.activeTrialing;
      pastDue += s.pastDue;
      if (s.trials > 0 || !Number.isFinite(minAgeDays)) {
        if (s.minAgeDays < minAgeDays) minAgeDays = s.minAgeDays;
        if (s.maxAgeDays > maxAgeDays) maxAgeDays = s.maxAgeDays;
      }
      for (const [code, cnt] of Object.entries(s.declineCodes)) {
        declineCodes[code] = (declineCodes[code] ?? 0) + cnt;
      }
      for (const c of s.currencies) currencySet.add(c);
    }

    if (!Number.isFinite(minAgeDays)) {
      minAgeDays = 0;
      maxAgeDays = 0;
    }

    const renewalUsdCents = r1UsdCents + r2UsdCents;
    const totalUsdCents = trialUsdCents + upsellUsdCents + renewalUsdCents;
    const refunds = upsellRefunded + renewalRefunded;
    const cohortDeclines = upsellDeclined + renewalDeclined;

    const label =
      groupBy === "total"
        ? "Итого"
        : groupBy === "country"
          ? countryNames[key] ?? (key === "UNKNOWN" ? "Неизвестно" : key)
          : groupBy === "day"
            ? shortRuDay(key)
            : `${shortRuDay(key)} – ${shortRuDay(weekEndKey(key))}`;

    return {
      key,
      label,
      code: groupBy === "country" && key !== "UNKNOWN" ? key : "",
      trials,
      trialUsdCents,
      trialDeclined,
      upsellCount,
      upsellTakeRate: trials > 0 ? (upsellCount / trials) * 100 : null,
      upsellUsdCents,
      upsellRefunded,
      upsellDeclined,
      r1Matured,
      r1Count,
      r1Rate: r1Matured > 0 ? (r1Count / r1Matured) * 100 : null,
      r1UsdCents,
      r1MatPct: trials > 0 ? (r1Matured / trials) * 100 : 0,
      r2Matured,
      r2Count,
      r2UsdCents,
      r2MatPct: trials > 0 ? (r2Matured / trials) * 100 : 0,
      renewalUsdCents,
      renewalRefunded,
      renewalDeclined,
      refunds,
      cohortDeclines,
      canceled,
      cancelRate: trials > 0 ? (canceled / trials) * 100 : null,
      activeTrialing,
      pastDue,
      totalUsdCents,
      ltvUsdCents: trials > 0 ? Math.round(totalUsdCents / trials) : 0,
      declineCodes,
      currencies: [...currencySet].sort(),
      minAgeDays,
      maxAgeDays,
    };
  });
}

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Builds a UTF-8 semicolon-delimited CSV matching CountryTable.tsx (Russian-locale Excel ready).
 */
export function buildCohortCsv(
  rows: CohortAggregated[],
  total: CohortAggregated,
  groupBy: CohortGroupBy,
  fromDay: string,
  toDay: string,
): string {
  const header = [
    groupBy === "country" ? "Код" : "Период",
    groupBy === "country" ? "Страна" : "Подпись",
    "С даты",
    "По дату",
    "Возраст, дн.",
    "Зрелость R1, %",
    "Зрелость R2, %",
    "Триалы куплено",
    "Триал, USD",
    "Ошибка оплаты триал (pay_declined)",
    "Апселы куплено",
    "Take, %",
    "Апсел, USD",
    "Ошибка оплаты апсел",
    "Рефанды",
    "1-е продление",
    "R1, %",
    "2-е+ продления",
    "Продления, USD",
    "Ошибка оплаты продления",
    "Отмены подписки, %",
    "Всего выручка, USD",
    "LTV, USD",
  ];

  const rowLine = (key: string, label: string, r: CohortAggregated) =>
    [
      key,
      label,
      fromDay,
      toDay,
      r.minAgeDays === r.maxAgeDays ? r.minAgeDays : `${r.minAgeDays}-${r.maxAgeDays}`,
      Math.round(r.r1MatPct),
      Math.round(r.r2MatPct),
      r.trials,
      (r.trialUsdCents / 100).toFixed(2),
      r.trialDeclined,
      r.upsellCount,
      r.upsellTakeRate !== null ? r.upsellTakeRate.toFixed(2) : "",
      (r.upsellUsdCents / 100).toFixed(2),
      r.upsellDeclined,
      r.refunds,
      r.r1Count,
      r.r1Rate !== null ? r.r1Rate.toFixed(2) : "",
      r.r2Count,
      (r.renewalUsdCents / 100).toFixed(2),
      r.renewalDeclined,
      r.cancelRate !== null ? r.cancelRate.toFixed(2) : "",
      (r.totalUsdCents / 100).toFixed(2),
      (r.ltvUsdCents / 100).toFixed(2),
    ]
      .map(csvCell)
      .join(";");

  const lines = [header.map(csvCell).join(";")];
  for (const r of rows) lines.push(rowLine(r.key, r.label, r));
  lines.push(rowLine("TOTAL", `Итого (${rows.length})`, total));
  return lines.join("\r\n");
}
