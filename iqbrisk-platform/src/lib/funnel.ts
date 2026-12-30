import { cache as requestCache } from "react";
import { and, count, countDistinct, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, min, or } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, funnelEvents, reportPurchases, subscriptionRenewals, subscriptions, users } from "@/db/schema";
import { config } from "./config";
import {
  monthlyRenewalMinor,
  renewalForecast,
  summarizeRevenue,
  trialRenewalCohort,
  type RenewalForecast,
  type TrialRenewalCohort,
} from "./revenue-metrics";
import { getFlowSteps, getQuizFlows, storedFlowCacheKey, TEST_ANALYTICS_FLOW, TEST_SPLIT_FLOWS, TEST_SPLIT_VARIANT } from "./quiz-flows";
import {
  ACTIVE_TEST_EXPERIMENT,
  STEP_EXPERIMENT_SLOTS,
  computeStepSplitConversion,
  experimentTableConfig,
} from "./test-flows";

export const FUNNEL_STEPS = getFlowSteps("default");

const STEP = /^[a-z0-9_-]{1,40}$/;
const SESSION = /^[A-Za-z0-9-]{8,80}$/;

/** Duration row. Kept out of FUNNEL_STEPS so it does not change the main drop-off counts. */
export const CHECKOUT_TIME_STEP = "checkout_time";
export const MAX_CHECKOUT_SECONDS = 30 * 60;

const TIME_BUCKETS: { id: string; label: string; from: number; to: number }[] = [
  { id: "under10", label: "Меньше 10 секунд", from: 0, to: 10 },
  { id: "s10", label: "10–30 секунд", from: 10, to: 30 },
  { id: "s30", label: "30–60 секунд", from: 30, to: 60 },
  { id: "m1", label: "1–3 минуты", from: 60, to: 181 },
  { id: "over3", label: "Больше 3 минут", from: 181, to: MAX_CHECKOUT_SECONDS + 1 },
];

const PAY_METHODS = [
  { id: "apple", label: "Apple Pay" },
  { id: "google", label: "Google Pay" },
  { id: "card", label: "Карта" },
] as const;

export type FunnelRange = "today" | "yesterday" | "7" | "30" | "all";

/** Timezone offset for analytics reporting: UTC+3 (e.g. MSK / EEST). */
export const ANALYTICS_TZ_OFFSET_HOURS = 3;
export const ANALYTICS_TZ_OFFSET_MS = ANALYTICS_TZ_OFFSET_HOURS * 60 * 60 * 1000;

const DAY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Midnight in UTC+3 of a calendar day (YYYY-MM-DD), returned as UTC Date. Invalid dates return null. */
export function utcDay(value: string | undefined | null): Date | null {
  if (!value) return null;
  const match = DAY_REGEX.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (utcDate.getUTCFullYear() !== year || utcDate.getUTCMonth() !== month - 1 || utcDate.getUTCDate() !== day) return null;
  return new Date(utcDate.getTime() - ANALYTICS_TZ_OFFSET_MS);
}

/** Converts a Date to YYYY-MM-DD string in UTC+3. */
export function dayKey(date: Date): string {
  const shifted = new Date(date.getTime() + ANALYTICS_TZ_OFFSET_MS);
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${shifted.getUTCFullYear()}-${month}-${day}`;
}

/** Midnight UTC+3 of the current calendar day, returned as UTC Date. */
export function utcToday(): Date {
  const now = new Date();
  const shifted = new Date(now.getTime() + ANALYTICS_TZ_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  return new Date(Date.UTC(year, month, day) - ANALYTICS_TZ_OFFSET_MS);
}

/** Midnight UTC+3 of yesterday's calendar day, returned as UTC Date. */
export function utcYesterday(): Date {
  const today = utcToday();
  return new Date(today.getTime() - 24 * 60 * 60 * 1000);
}

/** Advances date by exactly 24 hours (one calendar day in UTC+3). */
export function nextUtcDay(date: Date): Date {
  return new Date(date.getTime() + 24 * 60 * 60 * 1000);
}

const HOUR_MS = 60 * 60 * 1000;

export type ResolvedDateBounds = {
  since: Date | null;
  until: Date | null;
  range: FunnelRange | null;
  fromKey: string;
  toKey: string;
  todayKey: string;
  yesterdayKey: string;
  displayLabel: string;
  isCustom: boolean;
  /** UTC+3 start hour, 0–23. Full-day ranges use 0. */
  fromHour: number;
  /** UTC+3 exclusive end hour, 1–24. 24 means the end of the last selected day. */
  toHour: number;
};

function parseHour(value: string | null | undefined, fallback: number, min: number, max: number): number {
  if (value == null || value === "") return fallback;
  const hour = Number(value);
  if (!Number.isInteger(hour) || hour < min || hour > max) return fallback;
  return hour;
}

function hourClock(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function withFullDayHours(bounds: Omit<ResolvedDateBounds, "fromHour" | "toHour">): ResolvedDateBounds {
  return { ...bounds, fromHour: 0, toHour: 24 };
}

export function resolveDateBounds(params: {
  range?: string | null;
  from?: string | null;
  to?: string | null;
  fromHour?: string | null;
  toHour?: string | null;
}): ResolvedDateBounds {
  const today = utcToday();
  const yesterday = utcYesterday();
  const todayStr = dayKey(today);
  const yesterdayStr = dayKey(yesterday);

  const fromDay = utcDay(params.from);
  const toDay = utcDay(params.to);

  // If custom dates were supplied
  if (fromDay && toDay) {
    const [start, end] = fromDay.getTime() <= toDay.getTime() ? [fromDay, toDay] : [toDay, fromDay];
    const sKey = dayKey(start);
    const eKey = dayKey(end);
    let fromHour = parseHour(params.fromHour, 0, 0, 23);
    let toHour = parseHour(params.toHour, 24, 1, 24);
    let since = new Date(start.getTime() + fromHour * HOUR_MS);
    let until = toHour === 24 ? nextUtcDay(end) : new Date(end.getTime() + toHour * HOUR_MS);
    if (since.getTime() >= until.getTime()) {
      fromHour = 0;
      toHour = 24;
      since = start;
      until = nextUtcDay(end);
    }
    const fullDay = fromHour === 0 && toHour === 24;
    let label = `${sKey} → ${eKey} (UTC+3)`;
    if (sKey === eKey) {
      label = sKey === todayStr ? `Сегодня (${sKey}, UTC+3)` : sKey === yesterdayStr ? `Вчера (${sKey}, UTC+3)` : `${sKey} (UTC+3)`;
    }
    if (!fullDay) {
      label = sKey === eKey
        ? `${sKey} ${hourClock(fromHour)} → ${hourClock(toHour)} (UTC+3)`
        : `${sKey} ${hourClock(fromHour)} → ${eKey} ${hourClock(toHour)} (UTC+3)`;
    }
    return {
      since,
      until,
      range: null,
      fromKey: sKey,
      toKey: eKey,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: label,
      isCustom: true,
      fromHour,
      toHour,
    };
  }

  const r = params.range;

  if (r === "today") {
    return withFullDayHours({
      since: today,
      until: nextUtcDay(today),
      range: "today",
      fromKey: todayStr,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Сегодня (${todayStr}, UTC+3)`,
      isCustom: false,
    });
  }

  if (r === "yesterday") {
    return withFullDayHours({
      since: yesterday,
      until: today,
      range: "yesterday",
      fromKey: yesterdayStr,
      toKey: yesterdayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Вчера (${yesterdayStr}, UTC+3)`,
      isCustom: false,
    });
  }

  if (r === "7") {
    const sevenDaysAgo = new Date(today.getTime() - 6 * 86_400_000);
    const sevenKey = dayKey(sevenDaysAgo);
    return withFullDayHours({
      since: sevenDaysAgo,
      until: nextUtcDay(today),
      range: "7",
      fromKey: sevenKey,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Последние 7 дней (${sevenKey} → ${todayStr}, UTC+3)`,
      isCustom: false,
    });
  }

  if (r === "30") {
    const thirtyDaysAgo = new Date(today.getTime() - 29 * 86_400_000);
    const thirtyKey = dayKey(thirtyDaysAgo);
    return withFullDayHours({
      since: thirtyDaysAgo,
      until: nextUtcDay(today),
      range: "30",
      fromKey: thirtyKey,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Последние 30 дней (${thirtyKey} → ${todayStr}, UTC+3)`,
      isCustom: false,
    });
  }

  // "all" or default
  return withFullDayHours({
    since: null,
    until: null,
    range: "all",
    fromKey: "",
    toKey: "",
    todayKey: todayStr,
    yesterdayKey: yesterdayStr,
    displayLabel: "Всё время (UTC+3)",
    isCustom: false,
  });
}

export function rangeSince(range: "7" | "30" | "all" | null | string): Date | null {
  if (!range || range === "all") return null;
  const days = Number(range);
  if (isNaN(days) || days <= 0) return null;
  return new Date(Date.now() - days * 86_400_000);
}

const PAYMENT_CLICK_STEPS = [
  "pay_click",
  "pay_click_apple",
  "pay_click_google",
  "pay_click_card",
  "pay_wallet_submit",
  "pay_card_submit",
  "pay_declined",
  "trial",
  "trial_google",
  "trial_apple",
  "trial_card",
];

type EventRow = { sessionId: string; step: string; flow: string; createdAt: Date };

const filterFlow = (flowId?: string | null) => storedFlowCacheKey(flowId);
const filterCountry = (country?: string | null) => (country && country !== "all" ? country : "");

function flowCondition(flowKey: string) {
  if (!flowKey) return null;
  const flows = flowKey.split(",");
  return flows.length === 1 ? eq(funnelEvents.flow, flows[0]!) : inArray(funnelEvents.flow, flows);
}

function sessionsForFlow(flowId?: string | null) {
  const cond = flowCondition(filterFlow(flowId));
  if (!cond) return null;
  return db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(cond);
}

/** One filtered event-row scan per render/filter, shared by every session-based report. */
const loadEventRows = requestCache(
  (sinceMs: number | null, untilMs: number | null, flow: string, country: string): EventRow[] => {
    const bounds = [
      sinceMs !== null ? gte(funnelEvents.createdAt, new Date(sinceMs)) : null,
      untilMs !== null ? lt(funnelEvents.createdAt, new Date(untilMs)) : null,
      flowCondition(flow),
      country ? eq(funnelEvents.country, country) : null,
    ].filter((bound) => bound !== null);
    const query = db
      .select({
        sessionId: funnelEvents.sessionId,
        step: funnelEvents.step,
        flow: funnelEvents.flow,
        createdAt: funnelEvents.createdAt,
      })
      .from(funnelEvents);
    return (bounds.length ? query.where(and(...bounds)) : query).all();
  },
);

function getEventRows(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  return loadEventRows(since?.getTime() ?? null, until?.getTime() ?? null, filterFlow(flowId), filterCountry(country));
}

/** Grouped step totals, cached per render/filter so every report shares one aggregation. */
const loadStepCounts = requestCache(
  (sinceMs: number | null, untilMs: number | null, flow: string, country: string): Map<string, number> => {
    const query = db.select({ step: funnelEvents.step, people: count() }).from(funnelEvents);
    const bounds = [
      sinceMs !== null ? gte(funnelEvents.createdAt, new Date(sinceMs)) : null,
      untilMs !== null ? lt(funnelEvents.createdAt, new Date(untilMs)) : null,
      flowCondition(flow),
      country ? eq(funnelEvents.country, country) : null,
    ].filter((bound) => bound !== null);
    const counts = (bounds.length ? query.where(and(...bounds)) : query).groupBy(funnelEvents.step).all();
    const map = new Map(counts.map((row) => [row.step, row.people]));

    // Distinct visitors who clicked ANY payment method (Apple Pay, Google Pay, or Card)
    const clickBounds = [inArray(funnelEvents.step, PAYMENT_CLICK_STEPS), ...bounds];
    const clickRow = db
      .select({ people: countDistinct(funnelEvents.sessionId) })
      .from(funnelEvents)
      .where(and(...clickBounds))
      .all();
    map.set("pay_click", clickRow[0]?.people ?? 0);

    return map;
  },
);

function stepCounts(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  return loadStepCounts(
    since?.getTime() ?? null,
    until?.getTime() ?? null,
    filterFlow(flowId),
    filterCountry(country),
  );
}

function shareOf(people: number, baseline: number): number | null {
  return baseline === 0 ? null : (people / baseline) * 100;
}

/** Steps a session reached, keyed by session id. Built once per render/filter from the shared rows. */
const loadStepsBySession = requestCache((sinceMs: number | null, untilMs: number | null, flow: string, country: string) => {
  const map = new Map<string, Set<string>>();
  for (const row of loadEventRows(sinceMs, untilMs, flow, country)) {
    let steps = map.get(row.sessionId);
    if (!steps) map.set(row.sessionId, (steps = new Set()));
    steps.add(row.step);
  }
  return map;
});

function stepsBySession(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  return loadStepsBySession(
    since?.getTime() ?? null,
    until?.getTime() ?? null,
    filterFlow(flowId),
    filterCountry(country),
  );
}

const PAY_SUBMIT_STEPS = ["pay_card_submit", "pay_wallet_submit"];

function paidTrial(steps: Set<string>) {
  for (const step of steps) if (step === "trial" || step.startsWith("trial_")) return true;
  return false;
}

/** Visitors who pressed Pay and then bought the trial. Always a subset of the clickers. */
function trialPaidAfterClick(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  let paid = 0;
  for (const steps of stepsBySession(since, until, flowId, country).values()) {
    if (PAY_SUBMIT_STEPS.some((step) => steps.has(step)) && paidTrial(steps)) paid++;
  }
  return paid;
}

const CARD_ELEMENT_STEPS = ["pay_card_ready", "pay_card_loaderror", "pay_card_focus", "pay_card_typing", "pay_card_complete", "trial_card"];

/** True when Stripe was actually asked to render the card form for this session. */
function sessionSawCardElement(steps: Set<string>) {
  return CARD_ELEMENT_STEPS.some((step) => steps.has(step));
}

/**
 * Wallet buyers who later expand the card row. The element never mounts for them,
 * so they are not card-form visitors.
 */
function postPurchaseWalletClick(steps: Set<string>) {
  return (
    (steps.has("trial_google") || steps.has("trial_apple")) &&
    !sessionSawCardElement(steps)
  );
}

type CardProgressCounts = {
  opened: number;
  ready: number;
  focus: number;
  typing: number;
  complete: number;
  submit: number;
  paid: number;
  loadErrors: number;
  /** Accordion expanded, but Stripe was never mounted. Placeholder fields only. */
  accordionWithoutForm: number;
};

/**
 * Session-level card progression. Each count is a subset of the one above it.
 * A Pay click on the placeholder (no Stripe element) does not count as Clicked Pay,
 * and an accordion open with no element does not count as Opened Card.
 */
function cardProgressCounts(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null): CardProgressCounts {
  const counts: CardProgressCounts = {
    opened: 0,
    ready: 0,
    focus: 0,
    typing: 0,
    complete: 0,
    submit: 0,
    paid: 0,
    loadErrors: 0,
    accordionWithoutForm: 0,
  };

  for (const steps of stepsBySession(since, until, flowId, country).values()) {
    const sawElement = sessionSawCardElement(steps);
    if (!sawElement) {
      if (steps.has("pay_click_card") && !postPurchaseWalletClick(steps)) counts.accordionWithoutForm++;
      continue;
    }

    const isCardPaid =
      steps.has("trial_card") ||
      (paidTrial(steps) && !steps.has("trial_google") && !steps.has("trial_apple"));
    const isSubmittedToStripe =
      isCardPaid ||
      steps.has("pay_confirm_success") ||
      steps.has("pay_3ds_shown") ||
      [...steps].some((s) => s.startsWith("dec_"));

    const complete = steps.has("pay_card_complete") || isSubmittedToStripe;
    const submit = complete && (steps.has("pay_card_submit") || isSubmittedToStripe);
    const paid = submit && isCardPaid;
    const typing = steps.has("pay_card_typing") || complete;
    const focus = steps.has("pay_card_focus") || typing;
    const ready = steps.has("pay_card_ready") || focus;

    counts.opened++;
    if (steps.has("pay_card_loaderror")) counts.loadErrors++;
    if (ready) counts.ready++;
    if (focus) counts.focus++;
    if (typing) counts.typing++;
    if (complete) counts.complete++;
    if (submit) counts.submit++;
    if (paid) counts.paid++;
  }

  return counts;
}

export function funnelSessionOk(sessionId: string) {
  return SESSION.test(sessionId);
}

export function funnelStepOk(sessionId: string, step: string) {
  return funnelSessionOk(sessionId) && STEP.test(step);
}

function getSessionFlow(sessionId: string): string {
  try {
    const row = db
      .select({ flow: funnelEvents.flow })
      .from(funnelEvents)
      .where(eq(funnelEvents.sessionId, sessionId))
      .limit(1)
      .all();
    return row[0]?.flow ?? "default";
  } catch {
    return "default";
  }
}

function getSessionCountry(sessionId: string): string | null {
  try {
    const row = db
      .select({ country: funnelEvents.country })
      .from(funnelEvents)
      .where(and(eq(funnelEvents.sessionId, sessionId), isNotNull(funnelEvents.country)))
      .limit(1)
      .all();
    return row[0]?.country ?? null;
  } catch {
    return null;
  }
}

/** First time this browser reaches this step. Repeats are ignored, and existing rows are left as they are. */
export function recordFunnelStep(sessionId: string, step: string, flow?: string, country?: string | null) {
  if (step === CHECKOUT_TIME_STEP) return;
  const flowName = flow || getSessionFlow(sessionId);
  const countryCode = country || getSessionCountry(sessionId);
  db.insert(funnelEvents)
    .values({ id: crypto.randomUUID(), sessionId, step, flow: flowName, country: countryCode })
    .onConflictDoUpdate({
      target: [funnelEvents.sessionId, funnelEvents.step],
      set: { country: countryCode },
    })
    .run();
}

/** Latest time this browser kept the checkout form open. Replaces only the checkout_time row. */
export function recordCheckoutTime(sessionId: string, seconds: number, flow?: string, country?: string | null) {
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > MAX_CHECKOUT_SECONDS) return;
  const now = new Date();
  const flowName = flow || getSessionFlow(sessionId);
  const countryCode = country || getSessionCountry(sessionId);
  db.insert(funnelEvents)
    .values({ id: crypto.randomUUID(), sessionId, step: CHECKOUT_TIME_STEP, flow: flowName, country: countryCode, value: seconds, createdAt: now })
    .onConflictDoUpdate({
      target: [funnelEvents.sessionId, funnelEvents.step],
      set: { value: seconds, flow: flowName, country: countryCode, createdAt: now },
    })
    .run();
}

export type FunnelRow = {
  id: string;
  label: string;
  people: number;
  /** Share of the first step who reached this one, 0–100+. Null when nobody reached the first step. */
  continued: number | null;
  /** Drop-off rate leaving this step before reaching the next one (0–100%). Null on the last step or when this step had 0 people. */
  dropToNext?: number | null;
};

export type Q2SplitConversionRow = {
  flowId: "default" | typeof TEST_SPLIT_VARIANT;
  label: string;
  reachedHalf: number;
  reachedQ19: number;
  conversion: number | null;
};

export type Q2SplitConversionReport = {
  rows: Q2SplitConversionRow[];
  /** Sessions that recorded both original and horizon flows (excluded from the A/B comparison). */
  excludedCrossovers: number;
};

export type MacroStage = {
  id: string;
  label: string;
  people: number;
  overallRate: number | null;
  conversionFromPrev: number | null;
  dropFromPrev: number | null;
};

export type MacroFunnelSummary = {
  visitors: number;
  completedQuiz: number;
  emailLeads: number;
  openedPayment: number;
  clickedPayment: number;
  boughtTrial: number;
  boughtUpsell: number;
  completionRate: number | null;
  emailRate: number | null;
  checkoutRate: number | null;
  paymentClickRate: number | null;
  trialConversionRate: number | null;
  upsellTakeRate: number | null;
  stages: MacroStage[];
};

export type SplitVisitStart = {
  at: Date;
  fromKey: string;
  fromHour: number;
  label: string;
};

function toSplitVisitStart(raw: Date | number | string | null | undefined): SplitVisitStart | null {
  if (!raw) return null;
  const at = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(at.getTime())) return null;
  const shifted = new Date(at.getTime() + ANALYTICS_TZ_OFFSET_MS);
  const fromHour = shifted.getUTCHours();
  const fromKey = dayKey(at);
  return {
    at,
    fromKey,
    fromHour,
    label: `${fromKey} ${hourClock(fromHour)} UTC+3`,
  };
}

/** First variant-B flow event, snapped down to the UTC+3 hour so that visit stays in range. */
export function firstSplitVisitStart(): SplitVisitStart | null {
  const row = db
    .select({ at: min(funnelEvents.createdAt) })
    .from(funnelEvents)
    .where(eq(funnelEvents.flow, TEST_SPLIT_VARIANT))
    .all()[0];
  return toSplitVisitStart(row?.at);
}

/** First occurrence of a step-experiment variant B step inside `/test`, snapped down to the UTC+3 hour. */
export function firstStepVisitStart(step: string): SplitVisitStart | null {
  const testFlowCond = flowCondition(filterFlow(TEST_ANALYTICS_FLOW));
  const whereCond = testFlowCond ? and(eq(funnelEvents.step, step), testFlowCond) : eq(funnelEvents.step, step);
  const row = db
    .select({ at: min(funnelEvents.createdAt) })
    .from(funnelEvents)
    .where(whereCond)
    .all()[0];
  return toSplitVisitStart(row?.at);
}

/**
 * Session-level A/B conversion for a step-level experiment (e.g. `q18` vs `q18b` → `q04`).
 * Scoped strictly to `/test` flows so `/quiz` is never mixed in, even on `activeFlow === "all"`.
 */
export function stepSplitConversionReport(
  since: Date | null,
  until: Date | null = null,
  country: string | null | undefined,
  opts: {
    variantA: string;
    variantB: string;
    labelA: string;
    labelB: string;
    toStep: string;
  },
): SplitConversionReport {
  const bySession = new Map<string, { flows: Set<string>; steps: Set<string> }>();
  for (const row of getEventRows(since, until, TEST_ANALYTICS_FLOW, country)) {
    let session = bySession.get(row.sessionId);
    if (!session) bySession.set(row.sessionId, (session = { flows: new Set(), steps: new Set() }));
    session.flows.add(row.flow);
    session.steps.add(row.step);
  }
  return computeStepSplitConversion(bySession.values(), {
    variantA: opts.variantA,
    variantB: opts.variantB,
    labelA: opts.labelA,
    labelB: opts.labelB,
    toStep: opts.toStep,
    allowedFlows: TEST_SPLIT_FLOWS,
  });
}

export type SplitConversionRow = {
  flowId: string;
  label: string;
  reachedFrom: number;
  reachedTo: number;
  conversion: number | null;
};

export type SplitConversionReport = {
  rows: SplitConversionRow[];
  /** Sessions that recorded both variant A and variant B flows (excluded from the A/B comparison). */
  excludedCrossovers: number;
};

/**
 * Generic session-level A/B conversion between any two funnel steps for `/test`.
 * When `toStep === "trial"`, uses `paidTrial()` so `trial_*` variants count.
 * Mixed-flow crossover sessions are excluded from both variants.
 */
export function splitConversionReport(
  since: Date | null,
  until: Date | null = null,
  country: string | null | undefined,
  opts: {
    variantA: string;
    variantB: string;
    labelA: string;
    labelB: string;
    fromStep: string;
    toStep: string;
  },
): SplitConversionReport {
  const a = { reachedFrom: 0, reachedTo: 0 };
  const b = { reachedFrom: 0, reachedTo: 0 };
  let excludedCrossovers = 0;
  const bySession = new Map<string, { flows: Set<string>; steps: Set<string> }>();
  for (const row of getEventRows(since, until, TEST_ANALYTICS_FLOW, country)) {
    let session = bySession.get(row.sessionId);
    if (!session) bySession.set(row.sessionId, (session = { flows: new Set(), steps: new Set() }));
    session.flows.add(row.flow);
    session.steps.add(row.step);
  }
  const hitTo = (steps: Set<string>) =>
    opts.toStep === "trial" ? paidTrial(steps) : steps.has(opts.toStep);
  for (const session of bySession.values()) {
    const sawA = session.flows.has(opts.variantA);
    const sawB = session.flows.has(opts.variantB);
    if (sawA && sawB) {
      excludedCrossovers++;
      continue;
    }
    if (!session.steps.has(opts.fromStep)) continue;
    if (sawA) {
      a.reachedFrom++;
      if (hitTo(session.steps)) a.reachedTo++;
    } else if (sawB) {
      b.reachedFrom++;
      if (hitTo(session.steps)) b.reachedTo++;
    }
  }
  return {
    rows: [
      {
        flowId: opts.variantA,
        label: opts.labelA,
        reachedFrom: a.reachedFrom,
        reachedTo: a.reachedTo,
        conversion: shareOf(a.reachedTo, a.reachedFrom),
      },
      {
        flowId: opts.variantB,
        label: opts.labelB,
        reachedFrom: b.reachedFrom,
        reachedTo: b.reachedTo,
        conversion: shareOf(b.reachedTo, b.reachedFrom),
      },
    ],
    excludedCrossovers,
  };
}

/**
 * Session-level half → q19 conversion for the /test halfway-screen split.
 * Original is stored flow `default`; new is the active split variant. Mixed-flow sessions are excluded.
 */
export function q2SplitConversionReport(
  since: Date | null,
  until: Date | null = null,
  country?: string | null,
): Q2SplitConversionReport {
  const report = splitConversionReport(since, until, country, {
    variantA: "default",
    variantB: TEST_SPLIT_VARIANT,
    labelA: "A · original",
    labelB: "B · new",
    fromStep: "half",
    toStep: "q19",
  });
  return {
    rows: report.rows.map((r) => ({
      flowId: r.flowId as "default" | typeof TEST_SPLIT_VARIANT,
      label: r.label,
      reachedHalf: r.reachedFrom,
      reachedQ19: r.reachedTo,
      conversion: r.conversion,
    })),
    excludedCrossovers: report.excludedCrossovers,
  };
}

function combinedStepPeople(
  since: Date | null,
  until: Date | null,
  flowId: string | null | undefined,
  country: string | null | undefined,
  stepIds: readonly string[],
): number {
  let people = 0;
  for (const steps of stepsBySession(since, until, flowId, country).values()) {
    if (stepIds.some((id) => steps.has(id))) people++;
  }
  return people;
}

/** Screen order for the selected flow (or default). */
export function funnelReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): FunnelRow[] {
  const byStep = stepCounts(since, until, flowId, country);
  const steps = getFlowSteps(flowId);
  const baseline = steps.length ? (byStep.get(steps[0].id) ?? 0) : 0;
  const combinedSplit = !flowId || flowId === "all" || flowId === TEST_ANALYTICS_FLOW || flowId === "default";
  const stepVariantsBySlot = new Map<string, string[]>();
  if (flowId !== "quiz") {
    for (const [variant, slot] of Object.entries(STEP_EXPERIMENT_SLOTS)) {
      if ((byStep.get(variant) ?? 0) <= 0) continue;
      const group = stepVariantsBySlot.get(slot) ?? [slot];
      group.push(variant);
      stepVariantsBySlot.set(slot, group);
    }
  }
  const rows: FunnelRow[] = [];

  for (const step of steps) {
    // Merge historical triangles (q02) and current circles (q02b) into one Вопрос 2 row.
    if (combinedSplit && step.id === "q02b") continue;
    const isCombinedQ2 = combinedSplit && step.id === "q02";
    const variantGroup = stepVariantsBySlot.get(step.id);
    const people = isCombinedQ2
      ? combinedStepPeople(since, until, flowId, country, ["q02", "q02b"])
      : variantGroup
        ? combinedStepPeople(since, until, flowId, country, variantGroup)
        : (byStep.get(step.id) ?? 0);
    rows.push({
      id: step.id,
      label: isCombinedQ2 ? "Вопрос 2" : step.label,
      people,
      continued: shareOf(people, baseline),
      dropToNext: null,
    });
  }

  for (let i = 0; i < rows.length - 1; i++) {
    const current = rows[i]!;
    const next = rows[i + 1]!;
    if (current.people > 0) {
      const drop = ((current.people - next.people) / current.people) * 100;
      current.dropToNext = Math.max(0, Math.min(100, Math.round(drop * 10) / 10));
    }
  }
  return rows;
}

export function macroFunnelReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
  comparison?: FlowComparisonRow[],
  country?: string | null,
): MacroFunnelSummary {
  const byStep = stepCounts(since, until, flowId, country);
  let visitors = 0;
  if (flowId && flowId !== "all") {
    const steps = getFlowSteps(flowId);
    const firstStepId = steps.length ? steps[0].id : "q01";
    visitors = byStep.get(firstStepId) ?? 0;
  } else if (comparison && comparison.length > 0) {
    visitors = comparison.reduce((sum, c) => sum + c.visitors, 0);
  } else {
    visitors = byStep.get("q01") ?? 0;
  }

  const completedQuiz = byStep.get("analyzing") ?? 0;
  const emailLeads = byStep.get("email") ?? 0;
  const openedPayment = byStep.get("checkout") ?? 0;
  const clickedPayment = byStep.get("pay_click") ?? 0;
  const boughtTrial = byStep.get("trial") ?? 0;
  const boughtUpsell = byStep.get("upsell") ?? 0;

  const rawStages = [
    { id: "visitors", label: "Посетители", people: visitors },
    { id: "completed", label: "Прошли квиз", people: completedQuiz },
    { id: "email", label: "Указали свой email", people: emailLeads },
    { id: "checkout", label: "Увидели чекаут", people: openedPayment },
    { id: "pay_click", label: "Нажали на способ оплаты", people: clickedPayment },
    { id: "trial", label: "Купили триал", people: boughtTrial },
    { id: "upsell", label: "Купили апсел", people: boughtUpsell },
  ];

  let prev = visitors;
  const stages: MacroStage[] = rawStages.map((stage, idx) => {
    const overallRate = shareOf(stage.people, visitors);
    let conversionFromPrev: number | null = null;
    let dropFromPrev: number | null = null;
    if (idx > 0 && prev > 0) {
      conversionFromPrev = Math.min(100, Math.round((stage.people / prev) * 1000) / 10);
      dropFromPrev = Math.max(0, Math.round(((prev - stage.people) / prev) * 1000) / 10);
    }
    prev = stage.people;
    return {
      ...stage,
      overallRate,
      conversionFromPrev,
      dropFromPrev,
    };
  });

  return {
    visitors,
    completedQuiz,
    emailLeads,
    openedPayment,
    clickedPayment,
    boughtTrial,
    boughtUpsell,
    completionRate: shareOf(completedQuiz, visitors),
    emailRate: shareOf(emailLeads, visitors),
    checkoutRate: shareOf(openedPayment, visitors),
    paymentClickRate: shareOf(clickedPayment, visitors),
    trialConversionRate: shareOf(boughtTrial, visitors),
    upsellTakeRate: shareOf(boughtUpsell, boughtTrial),
    stages,
  };
}

export type FlowComparisonRow = {
  flowId: string;
  name: string;
  visitors: number;
  completedQuiz: number;
  emailLeads: number;
  sawOffer: number;
  fromStepCount: number;
  openedPayment: number;
  clickedPayment: number;
  boughtTrial: number;
  boughtUpsell: number;
  completionRate: number | null;
  conversionRate: number | null;
};

/** Summary metrics comparison across all active test variants. One pass over the shared event rows. */
export function funnelComparisonReport(since: Date | null, until: Date | null = null, country?: string | null): FlowComparisonRow[] {
  const flows = getQuizFlows();
  const tableCfg = experimentTableConfig(ACTIVE_TEST_EXPERIMENT);
  const byFlow = new Map<string, { steps: Map<string, number>; clickers: Set<string> }>();
  for (const row of getEventRows(since, until, null, country)) {
    let counts = byFlow.get(row.flow);
    if (!counts) byFlow.set(row.flow, (counts = { steps: new Map(), clickers: new Set() }));
    counts.steps.set(row.step, (counts.steps.get(row.step) ?? 0) + 1);
    if (PAYMENT_CLICK_STEPS.includes(row.step)) counts.clickers.add(row.sessionId);
  }

  const rowFor = (flowId: string, name: string, ids: string[]): FlowComparisonRow => {
    const stepsCount = new Map<string, number>();
    const clickers = new Set<string>();
    for (const id of ids) {
      const counts = byFlow.get(id);
      if (!counts) continue;
      for (const [step, n] of counts.steps) stepsCount.set(step, (stepsCount.get(step) ?? 0) + n);
      for (const sessionId of counts.clickers) clickers.add(sessionId);
    }
    const people = (step: string) => stepsCount.get(step) ?? 0;
    const steps = getFlowSteps(flowId === TEST_ANALYTICS_FLOW ? "default" : flowId);
    const firstStepId = steps.length ? steps[0].id : "";
    const visitors = firstStepId ? people(firstStepId) : 0;
    const completedQuiz = people("analyzing");
    const emailLeads = people("email");
    const sawOffer = people("offer");
    const fromStepCount = tableCfg.denominatorStep ? people(tableCfg.denominatorStep) : visitors;
    const openedPayment = people("checkout");
    const clickedPayment = clickers.size;
    const boughtTrial = people("trial");
    const boughtUpsell = people("upsell");
    return {
      flowId,
      name,
      visitors,
      completedQuiz,
      emailLeads,
      sawOffer,
      fromStepCount,
      openedPayment,
      clickedPayment,
      boughtTrial,
      boughtUpsell,
      completionRate: shareOf(completedQuiz, visitors),
      conversionRate: shareOf(boughtTrial, visitors),
    };
  };

  const otherFlows = Object.values(flows).filter(
    (flow) => flow.id !== "default" && flow.id !== "half_v2" && flow.id !== TEST_SPLIT_VARIANT && !(TEST_SPLIT_FLOWS as readonly string[]).includes(flow.id),
  );
  return [
    rowFor("default", "/test original", ["default"]),
    rowFor(TEST_SPLIT_VARIANT, "/test new", [TEST_SPLIT_VARIANT]),
    ...otherFlows.map((flow) => rowFor(flow.id, flow.name, [flow.id])),
  ];
}

export type VariantGuardrails = {
  trialGrossCount: number;
  trialRefundedCount: number;
  trialRefundRate: number | null;
  trialCanceledCount: number;
  trialCancelRate: number | null;
  upsellCount: number;
  upsellTakeRate: number | null;
  cohortRevenueUsdCents: number;
  skippedCurrencies: string[];
  renewal: TrialRenewalCohort;
};

/**
 * Cohort guardrail metrics per split variant for paid/fulfilled checkouts created in `[since, until)`.
 * Refunded charges are excluded from `upsellCount` and `cohortRevenueUsdCents`, and renewals are
 * joined strictly to this cohort's trial checkouts so older trials never leak into a newer split test.
 */
export function splitGuardrailsReport(
  since: Date | null,
  until: Date | null,
  variantIds: string[],
  country?: string | null,
): Record<string, VariantGuardrails> {
  const result: Record<string, VariantGuardrails> = {};

  for (const flowId of variantIds) {
    const flowFilter = checkoutFlowFilter(flowId);
    const filters = [
      inArray(checkouts.status, ["paid", "fulfilled"]),
      since ? gte(checkouts.createdAt, since) : null,
      until ? lt(checkouts.createdAt, until) : null,
      country && country !== "all" ? eq(checkouts.country, country) : null,
      flowFilter,
    ].filter((f) => f !== null);

    const rows = db
      .select({
        id: checkouts.id,
        kind: checkouts.kind,
        amountCents: checkouts.amountCents,
        currency: checkouts.currency,
        checkoutRefundedAt: checkouts.refundedAt,
        reportRefundedAt: reportPurchases.refundedAt,
      })
      .from(checkouts)
      .leftJoin(reportPurchases, eq(reportPurchases.checkoutId, checkouts.id))
      .where(and(...filters))
      .all();

    // The reportPurchases join can repeat a checkout; count each once and treat it as refunded if any row is.
    const unique = new Map<
      string,
      { kind: "subscription" | "report"; amountCents: number; currency: string; trialRefunded: boolean; refunded: boolean }
    >();
    for (const row of rows) {
      const trialRefunded = row.checkoutRefundedAt != null;
      const refunded = trialRefunded || row.reportRefundedAt != null;
      const existing = unique.get(row.id);
      if (!existing) {
        unique.set(row.id, { kind: row.kind, amountCents: row.amountCents, currency: row.currency, trialRefunded, refunded });
      } else {
        if (trialRefunded) existing.trialRefunded = true;
        if (refunded) existing.refunded = true;
      }
    }

    const trialCheckoutIds: string[] = [];
    const skipped = new Set<string>();
    let trialGrossCount = 0;
    let trialRefundedCount = 0;
    let upsellCount = 0;
    let cohortRevenueUsdCents = 0;

    for (const [id, charge] of unique) {
      if (charge.kind === "subscription") {
        trialGrossCount++;
        trialCheckoutIds.push(id);
        if (charge.trialRefunded) trialRefundedCount++;
      }
      if (charge.refunded) continue;
      if (charge.kind === "report") upsellCount++;
      const usd = toUsdCents(charge.amountCents, charge.currency);
      if (usd == null) skipped.add(charge.currency.toUpperCase());
      else cohortRevenueUsdCents += usd;
    }

    const canceledCheckoutIds = new Set<string>();
    for (let i = 0; i < trialCheckoutIds.length; i += ID_CHUNK) {
      const ids = trialCheckoutIds.slice(i, i + ID_CHUNK);
      const subRows = db
        .selectDistinct({ checkoutId: subscriptions.checkoutId })
        .from(subscriptions)
        .where(
          and(
            inArray(subscriptions.checkoutId, ids),
            or(inArray(subscriptions.status, ["canceling", "canceled"]), isNotNull(subscriptions.canceledAt)),
          ),
        )
        .all();
      for (const r of subRows) {
        if (r.checkoutId) canceledCheckoutIds.add(r.checkoutId);
      }

      const renewalRows = db
        .select({
          amountCents: subscriptionRenewals.amountCents,
          currency: subscriptionRenewals.currency,
        })
        .from(subscriptionRenewals)
        .innerJoin(subscriptions, eq(subscriptions.id, subscriptionRenewals.subscriptionId))
        .where(
          and(
            eq(subscriptionRenewals.status, "paid"),
            isNull(subscriptionRenewals.refundedAt),
            inArray(subscriptions.checkoutId, ids),
          ),
        )
        .all();
      for (const r of renewalRows) {
        const usd = toUsdCents(r.amountCents, r.currency);
        if (usd == null) skipped.add(r.currency.toUpperCase());
        else cohortRevenueUsdCents += usd;
      }
    }

    const trialNetCount = Math.max(0, trialGrossCount - trialRefundedCount);
    const trialCanceledCount = canceledCheckoutIds.size;

    result[flowId] = {
      trialGrossCount,
      trialRefundedCount,
      trialRefundRate: shareOf(trialRefundedCount, trialGrossCount),
      trialCanceledCount,
      trialCancelRate: shareOf(trialCanceledCount, trialGrossCount),
      upsellCount,
      upsellTakeRate: shareOf(upsellCount, trialNetCount),
      cohortRevenueUsdCents,
      skippedCurrencies: [...skipped].sort(),
      renewal: trialRenewalReport(since, until, flowId, country),
    };
  }

  return result;
}

export type PaymentMethodGroup = {
  id: string;
  title: string;
  note: string;
  rows: FunnelRow[];
};

function methodRows(prefix: string, byStep: Map<string, number>, baseline: number): FunnelRow[] {
  return PAY_METHODS.map((method) => countRow(`${prefix}_${method.id}`, method.label, byStep, baseline));
}

function countRow(id: string, label: string, byStep: Map<string, number>, baseline: number): FunnelRow {
  const people = byStep.get(id) ?? 0;
  return { id, label, people, continued: shareOf(people, baseline) };
}

export type CheckoutFormReport = {
  median: string;
  buckets: FunnelRow[];
};

function dateBounds(since: Date | null, until: Date | null) {
  return [since ? gte(funnelEvents.createdAt, since) : null, until ? lt(funnelEvents.createdAt, until) : null].filter((bound) => bound !== null);
}

function ruUnit(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function formatDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  const total = Math.round(seconds);
  if (total < 60) return `${total} ${ruUnit(total, "секунда", "секунды", "секунд")}`;
  const minutes = Math.floor(total / 60);
  const rem = total % 60;
  const minuteLabel = `${minutes} ${ruUnit(minutes, "минута", "минуты", "минут")}`;
  if (!rem) return minuteLabel;
  return `${minuteLabel} ${rem} ${ruUnit(rem, "секунда", "секунды", "секунд")}`;
}

function medianSeconds(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Time on the checkout form. Older visits have none, so they stay out of these counts. */
export function checkoutFormReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): CheckoutFormReport {
  const byStep = stepCounts(since, until, flowId, country);
  const opened = byStep.get("checkout") ?? 0;
  const bounds = dateBounds(since, until);
  const flowCond = flowCondition(filterFlow(flowId));
  const flowFilter = flowCond ? [flowCond] : [];
  const countryFilter = country && country !== "all" ? [eq(funnelEvents.country, country)] : [];
  const filters = [eq(funnelEvents.step, CHECKOUT_TIME_STEP), isNotNull(funnelEvents.value), ...bounds, ...flowFilter, ...countryFilter];
  const durations = db
    .select({ value: funnelEvents.value })
    .from(funnelEvents)
    .where(and(...filters))
    .all()
    .map((row) => row.value)
    .filter((value): value is number => typeof value === "number" && value >= 0 && value <= MAX_CHECKOUT_SECONDS);
  const counted = new Map(TIME_BUCKETS.map((bucket) => [bucket.id, 0]));
  for (const seconds of durations) {
    const bucket = TIME_BUCKETS.find((item) => seconds >= item.from && seconds < item.to);
    if (bucket) counted.set(bucket.id, (counted.get(bucket.id) ?? 0) + 1);
  }
  return {
    median: formatDuration(medianSeconds(durations)),
    buckets: TIME_BUCKETS.map((bucket) => {
      const people = counted.get(bucket.id) ?? 0;
      return { id: bucket.id, label: bucket.label, people, continued: shareOf(people, opened) };
    }),
  };
}

/** USD cents for a charge, or null when the currency has no list rate. JPY amounts are whole yen. */
export function toUsdCents(amountMinor: number, currency: string): number | null {
  const code = currency.toUpperCase();
  if (code === "USD") return amountMinor;
  if (code === "EUR") return Math.round(amountMinor * config.analytics.usdPerEur);
  if (code === "JPY") return Math.round(amountMinor * config.analytics.usdPerJpy * 100);
  return null;
}

export type RevenueReport = {
  revenueUsdCents: number;
  payingUsers: number;
  /** Null when nobody paid in a known currency. */
  arppuUsdCents: number | null;
  trialUsdCents: number;
  reportUsdCents: number;
  renewalUsdCents: number;
  renewalsCount: number;
  trialCount: number;
  upsellCount: number;
  trialPrices: { amountCents: number; currency: string; count: number }[];
  upsellPrices: { amountCents: number; currency: string; count: number }[];
  renewalPrices: { amountCents: number; currency: string; count: number }[];
  skippedCurrencies: string[];
  usdPerEur: number;
  usdPerJpy: number;
};

/**
 * One USD ARPPU for paid trial, report, and subscription renewal charges.
 * A refunded report or renewal is left out.
 * A specific flow only counts checkouts/renewals whose quiz session used that flow.
 */
export function revenueReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): RevenueReport {
  const filters = [
    inArray(checkouts.status, ["paid", "fulfilled"]),
    since ? gte(checkouts.createdAt, since) : null,
    until ? lt(checkouts.createdAt, until) : null,
    sessionsForFlow(flowId) ? inArray(checkouts.funnelSessionId, sessionsForFlow(flowId)!) : null,
    country && country !== "all" ? eq(checkouts.country, country) : null,
  ].filter((filter) => filter !== null);

  const rows = db
    .select({
      id: checkouts.id,
      email: checkouts.email,
      kind: checkouts.kind,
      amountCents: checkouts.amountCents,
      currency: checkouts.currency,
      checkoutRefundedAt: checkouts.refundedAt,
      refundedAt: reportPurchases.refundedAt,
    })
    .from(checkouts)
    .leftJoin(reportPurchases, eq(reportPurchases.checkoutId, checkouts.id))
    .where(and(...filters))
    .all();

  const charges = new Map<string, { email: string; kind: "subscription" | "report"; amountCents: number; currency: string; refunded: boolean }>();
  for (const row of rows) {
    const refunded = row.refundedAt != null || row.checkoutRefundedAt != null;
    const existing = charges.get(row.id);
    if (!existing) {
      charges.set(row.id, {
        email: row.email.trim().toLowerCase(),
        kind: row.kind,
        amountCents: row.amountCents,
        currency: row.currency,
        refunded,
      });
    } else if (refunded) {
      existing.refunded = true;
    }
  }

  const renewalFilters = [
    eq(subscriptionRenewals.status, "paid"),
    isNull(subscriptionRenewals.refundedAt),
    since ? gte(subscriptionRenewals.paidAt, since) : null,
    until ? lt(subscriptionRenewals.paidAt, until) : null,
    country && country !== "all" ? eq(subscriptionRenewals.country, country) : null,
    sessionsForFlow(flowId)
      ? inArray(
          subscriptionRenewals.checkoutId,
          db
            .select({ id: checkouts.id })
            .from(checkouts)
            .where(inArray(checkouts.funnelSessionId, sessionsForFlow(flowId)!)),
        )
      : null,
  ].filter((f) => f !== null);

  const renewalRows = db
    .select({
      id: subscriptionRenewals.id,
      amountCents: subscriptionRenewals.amountCents,
      currency: subscriptionRenewals.currency,
      email: users.email,
    })
    .from(subscriptionRenewals)
    .leftJoin(users, eq(users.id, subscriptionRenewals.userId))
    .where(and(...renewalFilters))
    .all();

  const summary = summarizeRevenue(charges.values(), renewalRows, toUsdCents);
  return {
    ...summary,
    usdPerEur: config.analytics.usdPerEur,
    usdPerJpy: config.analytics.usdPerJpy,
  };
}

const ID_CHUNK = 500;

function checkoutFlowFilter(flowId?: string | null) {
  const sessions = sessionsForFlow(flowId);
  if (!sessions) return null;
  return inArray(checkouts.funnelSessionId, sessions);
}

/**
 * Paid trials in the selected cohort whose trial window has already ended,
 * and how many of those paid a first renewal that is still not refunded.
 */
export function trialRenewalReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
  country?: string | null,
): TrialRenewalCohort {
  const maturedCutoff = new Date(Date.now() - config.pricing.trialDays * 86_400_000);
  const filters = [
    inArray(checkouts.status, ["paid", "fulfilled"]),
    eq(checkouts.kind, "subscription"),
    gt(checkouts.amountCents, 0),
    lte(checkouts.createdAt, maturedCutoff),
    since ? gte(checkouts.createdAt, since) : null,
    until ? lt(checkouts.createdAt, until) : null,
    country && country !== "all" ? eq(checkouts.country, country) : null,
    checkoutFlowFilter(flowId),
  ].filter((filter) => filter !== null);

  const matured = db.select({ id: checkouts.id }).from(checkouts).where(and(...filters)).all();
  if (!matured.length) return trialRenewalCohort(0, 0);

  const converted = new Set<string>();
  for (let i = 0; i < matured.length; i += ID_CHUNK) {
    const ids = matured.slice(i, i + ID_CHUNK).map((row) => row.id);
    const rows = db
      .selectDistinct({ checkoutId: subscriptions.checkoutId })
      .from(subscriptionRenewals)
      .innerJoin(subscriptions, eq(subscriptions.id, subscriptionRenewals.subscriptionId))
      .where(
        and(
          eq(subscriptionRenewals.status, "paid"),
          isNull(subscriptionRenewals.refundedAt),
          inArray(subscriptions.checkoutId, ids),
        ),
      )
      .all();
    for (const row of rows) {
      if (row.checkoutId) converted.add(row.checkoutId);
    }
  }
  return trialRenewalCohort(matured.length, converted.size);
}

/**
 * Expected first renewals from subscriptions still set to renew.
 * The date range is not applied: these trials can still convert whenever they started.
 * Flow and country filters still apply. The rate comes from the selected cohort.
 */
export function renewalForecastReport(
  ratePercent: number | null,
  flowId?: string | null,
  country?: string | null,
): RenewalForecast {
  const filters = [
    eq(subscriptions.status, "trialing"),
    inArray(checkouts.status, ["paid", "fulfilled"]),
    eq(checkouts.kind, "subscription"),
    gt(checkouts.amountCents, 0),
    country && country !== "all" ? eq(checkouts.country, country) : null,
    checkoutFlowFilter(flowId),
  ].filter((filter) => filter !== null);

  const rows = db
    .select({
      currency: subscriptions.currency,
      checkoutCurrency: checkouts.currency,
    })
    .from(subscriptions)
    .innerJoin(checkouts, eq(checkouts.id, subscriptions.checkoutId))
    .where(and(...filters))
    .all();

  return renewalForecast(
    ratePercent,
    rows.map((row) => ({ currency: (row.currency ?? row.checkoutCurrency ?? "").toUpperCase() })),
    monthlyRenewalMinor,
    toUsdCents,
  );
}

export type DynamicsDay = {
  day: string;
  visitors: number;
  completedQuiz: number;
  boughtTrial: number;
  boughtUpsell: number;
  completionRate: number | null;
  trialConversionRate: number | null;
  upsellTakeRate: number | null;
  revenueUsdCents: number;
  payingUsers: number;
  arppuUsdCents: number | null;
  trialUsdCents: number;
  reportUsdCents: number;
  renewalUsdCents: number;
  trialCount: number;
  upsellCount: number;
  renewalCount: number;
};

export type DynamicsReport = {
  days: DynamicsDay[];
  /** Why the window differs from the selected dates, or null when it matches. */
  note: string | null;
};

const DYNAMICS_MIN_DAYS = 7;
const DYNAMICS_MAX_DAYS = 31;
const DAY_MS = 86_400_000;

/** Calendar window for a sparkline. One selected day, or "all time", is widened so there is a trend to read. */
export function dynamicsWindow(from?: string | null, to?: string | null): { start: Date; end: Date; note: string | null } {
  const today = utcToday();
  let start = utcDay(from);
  let end = utcDay(to);
  let note: string | null = null;

  if (!start || !end) {
    end = today;
    start = new Date(today.getTime() - (DYNAMICS_MAX_DAYS - 1) * DAY_MS);
    note = `Показаны последние ${DYNAMICS_MAX_DAYS} дней.`;
  } else {
    if (start.getTime() > end.getTime()) [start, end] = [end, start];
    const span = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
    if (span > DYNAMICS_MAX_DAYS) {
      start = new Date(end.getTime() - (DYNAMICS_MAX_DAYS - 1) * DAY_MS);
      note = `Показаны последние ${DYNAMICS_MAX_DAYS} дней выбранного периода.`;
    } else if (span < DYNAMICS_MIN_DAYS) {
      start = new Date(end.getTime() - (DYNAMICS_MIN_DAYS - 1) * DAY_MS);
      note = `Показаны ${DYNAMICS_MIN_DAYS} дней до ${dayKey(end)}, чтобы был виден тренд.`;
    }
  }

  return { start, end, note };
}

/**
 * Metrics for each calendar day (UTC+3), computed by the same reports as the headline numbers.
 * One selected day, or "all time", is widened to a window that still shows a trend.
 */
export function dynamicsReport(params: {
  from?: string | null;
  to?: string | null;
  flowId?: string | null;
  country?: string | null;
}): DynamicsReport {
  const { start, end, note } = dynamicsWindow(params.from, params.to);

  const flowId = params.flowId && params.flowId !== "all" ? params.flowId : null;
  const country = params.country && params.country !== "all" ? params.country : null;
  const days: DynamicsDay[] = [];

  for (let t = start.getTime(); t <= end.getTime(); t += DAY_MS) {
    const since = new Date(t);
    const until = nextUtcDay(since);
    const comparison = funnelComparisonReport(since, until, country);
    const macro = macroFunnelReport(since, until, flowId, comparison, country);
    const revenue = revenueReport(since, until, flowId, country);
    days.push({
      day: dayKey(since),
      visitors: macro.visitors,
      completedQuiz: macro.completedQuiz,
      boughtTrial: macro.boughtTrial,
      boughtUpsell: macro.boughtUpsell,
      completionRate: macro.completionRate,
      trialConversionRate: macro.trialConversionRate,
      upsellTakeRate: macro.upsellTakeRate,
      revenueUsdCents: revenue.revenueUsdCents,
      payingUsers: revenue.payingUsers,
      arppuUsdCents: revenue.arppuUsdCents,
      trialUsdCents: revenue.trialUsdCents,
      reportUsdCents: revenue.reportUsdCents,
      renewalUsdCents: revenue.renewalUsdCents,
      trialCount: revenue.trialCount,
      upsellCount: revenue.upsellCount,
      renewalCount: revenue.renewalsCount,
    });
  }

  return { days, note };
}

/** Distinct visitors who selected or paid with each payment method. Downstream usage implies selection. */
function methodClickCounts(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null): Record<string, number> {
  const counts: Record<string, number> = { apple: 0, google: 0, card: 0 };
  for (const steps of stepsBySession(since, until, flowId, country).values()) {
    const isGoogle =
      steps.has("pay_click_google") ||
      steps.has("trial_google") ||
      steps.has("pay_declined_google") ||
      steps.has("upsell_google");
    const isApple =
      steps.has("pay_click_apple") ||
      steps.has("trial_apple") ||
      steps.has("pay_declined_apple") ||
      steps.has("upsell_apple");
    const isCard =
      steps.has("pay_click_card") ||
      steps.has("pay_card_ready") ||
      steps.has("pay_card_submit") ||
      steps.has("trial_card") ||
      steps.has("pay_declined_card");

    if (isApple) counts.apple++;
    if (isGoogle) counts.google++;
    if (isCard) counts.card++;
  }
  return counts;
}

/** Clicks, the method Stripe charged, then refusals of the trial and the upsell. */
export function paymentMethodReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): PaymentMethodGroup[] {
  const byStep = stepCounts(since, until, flowId, country);
  const opened = byStep.get("checkout") ?? 0;
  const trial = byStep.get("trial") ?? 0;
  const clicks = methodClickCounts(since, until, flowId, country);
  return [
    {
      id: "clicks",
      title: "Выбрали способ оплаты",
      note: "% посетителей оплаты, которые нажали или открыли каждый вариант",
      rows: PAY_METHODS.map((method) => ({
        id: `pay_click_${method.id}`,
        label: method.label,
        people: clicks[method.id] ?? 0,
        continued: shareOf(clicks[method.id] ?? 0, opened),
      })),
    },
    {
      id: "trial",
      title: "Купили триал через",
      note: "% покупателей триала по каждому способу",
      rows: methodRows("trial", byStep, trial),
    },
    {
      id: "upsell",
      title: "Купили upsell через",
      note: "% покупателей пробного периода, которые также купили upsell",
      rows: methodRows("upsell", byStep, trial),
    },
    {
      id: "trial-declined",
      title: "Пробный период отклонён или заблокирован",
      note: "% посетителей оплаты, чья попытка была отклонена или заблокирована (включая повторы)",
      rows: [countRow("pay_declined", "Любой способ", byStep, opened), ...methodRows("pay_declined", byStep, opened)],
    },
    {
      id: "upsell-declined",
      title: "Upsell отклонён или заблокирован",
      note: "% покупателей пробного периода, чей upsell был отклонён или заблокирован",
      rows: [countRow("upsell_declined", "Карта", byStep, trial)],
    },
  ];
}

export type CardMicroStep = {
  id: string;
  stepId: string;
  label: string;
  sublabel: string;
  people: number;
  overallRate: number | null;
  conversionFromPrev: number | null;
  dropFromPrev: number | null;
};

export type CardIssueRow = {
  id: string;
  label: string;
  people: number;
  rate: number | null;
};

export type CardCheckoutReport = {
  openedCard: number;
  steps: CardMicroStep[];
  biggestDrop: {
    fromStep: string;
    toStep: string;
    dropPercent: number;
    insight: string;
  } | null;
  validationErrors: CardIssueRow[];
  declineReasons: CardIssueRow[];
  loadErrors: number;
  /** Accordion opens where Stripe never mounted. Kept out of the 7 steps. */
  accordionWithoutForm: number;
  syncedFrom: Date | null;
  legacyExcluded: number;
  isAwaitingData: boolean;
};

const VALIDATION_LABELS: Record<string, string> = {
  incomplete_number: "Неполный номер карты",
  invalid_number: "Неверный номер карты",
  incomplete_cvc: "Неполный код CVC",
  invalid_cvc: "Неверный код CVC",
  incomplete_expiry: "Неполная дата окончания",
  invalid_expiry_year_past: "Карта просрочена (год в прошлом)",
  invalid_expiry_month_past: "Карта просрочена (месяц в прошлом)",
  incomplete_postal_code: "Неполный ZIP / почтовый индекс",
  invalid_postal_code: "Неверный ZIP / почтовый индекс",
  invalid_email: "Неверный email",
  incomplete_card: "Неполные данные карты",
};

const DECLINE_LABELS: Record<string, string> = {
  insufficient_funds: "Недостаточно средств на счёте",
  card_declined: "Карта отклонена банком-эмитентом",
  do_not_honor: "Do not honor (банк-эмитент заблокировал)",
  expired_card: "Срок карты истёк",
  incorrect_cvc: "Неверный код CVC",
  incorrect_number: "Неверный номер карты",
  processing_error: "Временная ошибка обработки банка",
  authentication_required: "Проверка 3D Secure / SCA не пройдена",
  payment_intent_authentication_failure: "Проверка 3D Secure не пройдена",
  generic_decline: "Общий отказ банка",
  highest_risk_level: "Заблокировано антифродом (Radar)",
  stolen_card: "Сообщение об украденной карте",
  lost_card: "Сообщение об утерянной карте",
  test_mode_decline: "Отказ тестовой карты",
};

/** Generic Stripe error codes that surface on the pay-confirm path (err_* steps). */
const ERR_LABELS: Record<string, string> = {
  api_connection_error: "Ошибка сети при соединении со Stripe",
  api_error: "Ошибка Stripe API",
  rate_limit_error: "Достигнут лимит запросов Stripe",
  invalid_request_error: "Некорректный запрос к Stripe",
  webhook_signature_verification_failed: "Подпись webhook не совпала",
  idempotency_error: "Повторный запрос оплаты",
  charge_already_captured: "Списание уже проведено",
  card_declined: "Карта отклонена банком-эмитентом",
  expired_card: "Срок карты истёк",
  incorrect_cvc: "Неверный код CVC",
  incorrect_number: "Неверный номер карты",
  incorrect_zip: "Неверный ZIP / почтовый индекс",
  payment_intent_authentication_failure: "Проверка 3D Secure не пройдена",
  processing_error: "Временная ошибка обработки банка",
  actions_missing: "Действия Stripe недоступны",
  confirm_unknown: "Нераспознанный ответ Stripe",
  confirm_exception: "Исключение при оплате на клиенте",
  card_load_error: "Stripe Element не загрузился",
  tab_closed_during_pay: "Вкладка закрыта во время обработки",
  abandoned_open: "Брошено (сессия Stripe открыта)",
  session_expired: "Сессия оплаты Stripe истекла",
  no_checkout_row: "Брошено до создания сессии",
  paid_unmarked: "Оплачено в Stripe (не отмечено в воронке)",
  checkout_failed: "Оплата Stripe не прошла",
};

/** Humanizes dec_/val_/err_ codes in one place. */
export function outcomeCodeLabel(code: string): string {
  return ERR_LABELS[code] ?? DECLINE_LABELS[code] ?? VALIDATION_LABELS[code] ?? humanizeCode(code, "");
}

function humanizeCode(code: string, prefix: string): string {
  const raw = code.startsWith(prefix) ? code.slice(prefix.length) : code;
  return raw
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Every step introduced by the card telemetry rollout. The epoch starts at the first one. */
const TELEMETRY_STEPS = [
  "pay_card_ready",
  "pay_card_loaderror",
  "pay_card_focus",
  "pay_card_typing",
  "pay_card_complete",
  "pay_card_submit",
  "pay_wallet_submit",
  "pay_confirm_success",
  "pay_confirm_loaderror",
  "pay_confirm_unknown",
  "pay_confirm_exception",
];

const getTelemetryEpoch = requestCache((): Date | null => {
  try {
    const row = db
      .select({ sessionId: funnelEvents.sessionId, createdAt: funnelEvents.createdAt })
      .from(funnelEvents)
      .where(inArray(funnelEvents.step, TELEMETRY_STEPS))
      .orderBy(funnelEvents.createdAt)
      .limit(1)
      .all();

    if (!row[0]) return null;

    // Buffer by 60 seconds to ensure the pay_click_card event (which fires 1-3 seconds
    // before pay_card_ready while the Stripe element mounts) is not cut off by the timestamp boundary.
    const earliest = row[0].createdAt;
    return new Date(earliest.getTime() - 60_000);
  } catch {
    return null;
  }
});

export function cardCheckoutReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
  country?: string | null,
): CardCheckoutReport {
  const telemetryEpoch = getTelemetryEpoch();
  const allByStep = stepCounts(since, until, flowId, country);
  const totalRawCardOpeners = allByStep.get("pay_click_card") ?? 0;

  // If no new telemetry event has been recorded yet anywhere in the database,
  // older visits only recorded pay_click_card, which would create a false 100% drop.
  if (!telemetryEpoch) {
    return {
      openedCard: 0,
      steps: [],
      biggestDrop: null,
      validationErrors: [],
      declineReasons: [],
      loadErrors: 0,
      accordionWithoutForm: 0,
      syncedFrom: null,
      legacyExcluded: totalRawCardOpeners,
      isAwaitingData: true,
    };
  }

  // Synchronize cohort: only include sessions on or after telemetry rollout
  const syncedSince = since && since > telemetryEpoch ? since : telemetryEpoch;
  const byStep = stepCounts(syncedSince, until, flowId, country);

  const progress = cardProgressCounts(syncedSince, until, flowId, country);
  const loadErrors = progress.loadErrors;
  const cardReady = progress.ready;
  const cardFocus = progress.focus;
  const cardTyping = progress.typing;
  const cardComplete = progress.complete;
  const cardSubmit = progress.submit;
  const cardTrial = progress.paid;
  const openedCard = progress.opened;
  const accordionWithoutForm = progress.accordionWithoutForm;

  // Clicks recorded before card-element telemetry existed. Same-day placeholder
  // opens are accordionWithoutForm, not "older visits".
  const legacyUntil = since && since > telemetryEpoch ? since : telemetryEpoch;
  const legacyExcluded = stepCounts(since, legacyUntil, flowId, country).get("pay_click_card") ?? 0;

  const rawSteps = [
    {
      id: "open",
      stepId: "pay_click_card",
      label: "Открыли карту",
      sublabel: "Форма карты Stripe действительно открылась",
      people: openedCard,
    },
    {
      id: "ready",
      stepId: "pay_card_ready",
      label: "Форма загрузилась",
      sublabel: "Элемент Stripe готов и доступен",
      people: cardReady,
    },
    {
      id: "focus",
      stepId: "pay_card_focus",
      label: "Фокус в поле",
      sublabel: "Нажали внутри поля карты",
      people: cardFocus,
    },
    {
      id: "typing",
      stepId: "pay_card_typing",
      label: "Начали ввод",
      sublabel: "Ввели хотя бы одну цифру карты",
      people: cardTyping,
    },
    {
      id: "complete",
      stepId: "pay_card_complete",
      label: "Карта валидна",
      sublabel: "Все поля верны и заполнены",
      people: cardComplete,
    },
    {
      id: "submit",
      stepId: "pay_card_submit",
      label: "Нажали Pay",
      sublabel: "Pay нажата после валидной карты",
      people: cardSubmit,
    },
    {
      id: "paid",
      stepId: "trial_card",
      label: "Пробный период оплачен",
      sublabel: "Авторизация прошла, пробный период куплен",
      people: cardTrial,
    },
  ];

  let prevPeople = openedCard;
  let maxDropPercent = 0;
  let biggestDrop: CardCheckoutReport["biggestDrop"] = null;

  const steps: CardMicroStep[] = rawSteps.map((s, idx) => {
    const overallRate = shareOf(s.people, openedCard);
    let conversionFromPrev: number | null = null;
    let dropFromPrev: number | null = null;

    if (idx > 0 && prevPeople > 0) {
      conversionFromPrev = Math.min(100, Math.round((s.people / prevPeople) * 1000) / 10);
      dropFromPrev = Math.max(0, Math.round(((prevPeople - s.people) / prevPeople) * 1000) / 10);

      if (dropFromPrev > maxDropPercent && prevPeople >= 3) {
        maxDropPercent = dropFromPrev;
        let insight = "";
        if (s.id === "ready") {
          insight =
            loadErrors > 0
              ? `Записано ошибок загрузки Stripe Element: ${loadErrors}. Смотрите клиентские ошибки ниже.`
              : "Элемент Stripe открыли, но он так и не стал готов, и ошибка загрузки не записана.";
        } else if (s.id === "focus") {
          insight = "Открыли форму карты и ушли, не тронув ни одного поля. Похоже на сомнение из-за условий повторного списания $39.99/мес или карты не было под рукой.";
        } else if (s.id === "typing") {
          insight = "Нажали в поле карты, но ничего не ввели. Скорее проверяли автозаполнение браузера или остановились, увидев поля.";
        } else if (s.id === "complete") {
          insight = "Начали ввод, но бросили до заполнения всех полей (номер, срок, CVC). Смотрите ошибки проверки ниже.";
        } else if (s.id === "submit") {
          insight = "Заполнили верные данные карты, но не нажали Pay. Проверьте, не перекрыла ли кнопка мобильная клавиатура, или человек передумал перед подтверждением.";
        } else if (s.id === "paid") {
          insight = "Нажали Pay, но транзакция отклонена или не прошла. Смотрите причины отказа банка и ошибки проверки ниже.";
        }

        biggestDrop = {
          fromStep: rawSteps[idx - 1].label,
          toStep: s.label,
          dropPercent: dropFromPrev,
          insight,
        };
      }
    }
    prevPeople = s.people;

    return {
      ...s,
      overallRate,
      conversionFromPrev,
      dropFromPrev,
    };
  });

  const validationErrors: CardIssueRow[] = [];
  const declineReasons: CardIssueRow[] = [];

  for (const [step, count] of byStep.entries()) {
    if (count <= 0) continue;
    if (step.startsWith("val_")) {
      const code = step.slice(4);
      const label = VALIDATION_LABELS[code] ?? humanizeCode(code, "");
      validationErrors.push({
        id: step,
        label,
        people: count,
        rate: shareOf(count, openedCard),
      });
    } else if (step.startsWith("dec_")) {
      const code = step.slice(4);
      const label = DECLINE_LABELS[code] ?? humanizeCode(code, "");
      declineReasons.push({
        id: step,
        label,
        people: count,
        rate: shareOf(count, openedCard),
      });
    }
  }

  validationErrors.sort((a, b) => b.people - a.people);
  declineReasons.sort((a, b) => b.people - a.people);

  return {
    openedCard,
    steps,
    biggestDrop,
    validationErrors,
    declineReasons,
    loadErrors,
    accordionWithoutForm,
    syncedFrom: telemetryEpoch,
    legacyExcluded,
    isAwaitingData: false,
  };
}

export type PayOutcome = {
  id: string;
  label: string;
  people: number;
  /** Share of people who clicked Pay, 0–100. Null when nobody clicked. */
  rate: number | null;
  /** Most common raw code behind this bucket, e.g. "do not honor". */
  topCode: string | null;
};

export type PayOutcomeClass = { id: string; codes: string[] };

export type PayOutcomeReport = {
  clicked: number;
  paid: number;
  outcomes: PayOutcome[];
};

const PAY_OUTCOME_LABELS: Record<string, string> = {
  paid: "Оплатили пробный период",
  declined: "Отклонил банк",
  blocked: "Заблокировала форма",
  unsettled: "Подтвердили, списание не прошло",
  error: "Ошибка оплаты",
  threeds: "Бросили проверку 3DS",
  nosignal: "Нет сигнала",
};

/** Display order of the outcome buckets, most desirable first. */
const PAY_OUTCOME_ORDER = ["paid", "declined", "blocked", "unsettled", "error", "threeds", "nosignal"];

/** Steps that mean the visitor saw a 3D Secure challenge. */
const THREE_DS_STEPS = ["pay_3ds_required", "pay_3ds_shown"];

/**
 * Sorts one pay-clicker's step set into what happened after Pay.
 * Order matters: paid wins, then a real decline, then a form block, then unsettled, error, 3DS, nothing.
 */
export function classifyPayOutcome(steps: Set<string>): PayOutcomeClass {
  if (paidTrial(steps)) return { id: "paid", codes: [] };
  if ([...steps].some((s) => s.startsWith("dec_") || s.startsWith("pay_declined"))) {
    const codes: string[] = [];
    for (const s of steps) if (s.startsWith("dec_")) codes.push(s.slice(4));
    if (codes.length === 0) codes.push("card_declined");
    return { id: "declined", codes };
  }
  if ([...steps].some((s) => s.startsWith("val_") || s === "pay_card_val_error")) {
    const codes: string[] = [];
    for (const s of steps) if (s.startsWith("val_")) codes.push(s.slice(4));
    if (codes.length === 0) codes.push("incomplete_card");
    return { id: "blocked", codes };
  }
  if (steps.has("pay_confirm_success") || steps.has("handoff_pending")) return { id: "unsettled", codes: ["paid_unmarked"] };
  if ([...steps].some((s) => ["pay_card_error", "pay_card_loaderror", "pay_confirm_loaderror", "pay_confirm_unknown", "pay_confirm_exception"].includes(s))) {
    const codes: string[] = [];
    for (const s of steps) if (s.startsWith("err_")) codes.push(s.slice(4));
    if (codes.length === 0) {
      if (steps.has("pay_confirm_loaderror")) codes.push("actions_missing");
      else if (steps.has("pay_confirm_unknown")) codes.push("confirm_unknown");
      else if (steps.has("pay_confirm_exception")) codes.push("confirm_exception");
      else if (steps.has("pay_card_loaderror")) codes.push("card_load_error");
      else if (steps.has("pay_card_error")) codes.push("processing_error");
    }
    return { id: "error", codes };
  }
  if (THREE_DS_STEPS.some((s) => steps.has(s))) return { id: "threeds", codes: ["payment_intent_authentication_failure"] };
  if (steps.has("pay_tab_closed")) return { id: "nosignal", codes: ["tab_closed_during_pay"] };
  return { id: "nosignal", codes: [] };
}

/**
 * One row per visitor who pressed Pay, sorted into what happened next.
 */
export function payOutcomeReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): PayOutcomeReport {
  const buckets = new Map<string, { people: number; codes: Map<string, number> }>();
  let clicked = 0;

  for (const steps of stepsBySession(since, until, flowId, country).values()) {
    if (!PAY_SUBMIT_STEPS.some((step) => steps.has(step))) continue;
    clicked++;

    const { id, codes } = classifyPayOutcome(steps);
    let bucket = buckets.get(id);
    if (!bucket) buckets.set(id, (bucket = { people: 0, codes: new Map() }));
    bucket.people++;
    for (const code of codes) bucket.codes.set(code, (bucket.codes.get(code) ?? 0) + 1);
  }

  const outcomes: PayOutcome[] = PAY_OUTCOME_ORDER.map((id) => {
    const bucket = buckets.get(id);
    const people = bucket?.people ?? 0;
    const top = bucket ? [...bucket.codes.entries()].sort((a, b) => b[1] - a[1])[0] : undefined;
    return {
      id,
      label: PAY_OUTCOME_LABELS[id],
      people,
      rate: shareOf(people, clicked),
      topCode: top ? outcomeCodeLabel(top[0]) : null,
    };
  });

  return { clicked, paid: buckets.get("paid")?.people ?? 0, outcomes };
}

// ── Per-session failure table ─────────────────────────────────────────────────

export type PayFailureStep = { step: string; at: Date };

export type PayFailureRow = {
  sessionId: string;
  /** When the visitor first pressed Pay. */
  clickedAt: Date;
  /** card | apple | google | wallet (wallet = submit without a method-specific click). */
  method: "card" | "apple" | "google" | "wallet";
  /** Outcome bucket id from classifyPayOutcome. */
  outcome: string;
  /** First dec_/val_ code, humanized. Null when no specific code was recorded. */
  code: string | null;
  /** Time-ordered step trail, capped for display. */
  steps: PayFailureStep[];
};

export type PayFailuresReport = { rows: PayFailureRow[]; total: number; shown: number };
/** Short alias used by the funnel page. */
export type FailuresReport = PayFailuresReport;

const PAY_FAILURE_TRAIL_CAP = 15;

/** Steps worth showing in the autopsy trail: the checkout/payment lifecycle, not quiz answers (q01…, mword, lk1, …). */
function isTrailStep(step: string): boolean {
  return (
    step.startsWith("pay_") ||
    step.startsWith("dec_") ||
    step.startsWith("val_") ||
    step.startsWith("err_") ||
    step.startsWith("trial") ||
    step === "checkout" ||
    step === "checkout_expired" ||
    step === "handoff_pending" ||
    step === "upsell" ||
    step === "upsell_declined"
  );
}

/** How the visitor tried to pay, inferred from which submit/click steps the session has. */
function payMethod(steps: Set<string>): PayFailureRow["method"] {
  if (steps.has("pay_card_submit")) return "card";
  if (steps.has("pay_click_apple")) return "apple";
  if (steps.has("pay_click_google")) return "google";
  return "wallet";
}

/**
 * Every visitor in range who pressed Pay but did not end up paying,
 * with the method, the outcome bucket and the exact error trail.
 */
export function payFailuresReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
  country?: string | null,
  maxRows = 50,
): PayFailuresReport {
  // Session → time-ordered steps (createdAt kept: the table answers "when did what happen")
  const bySession = new Map<string, { step: string; at: Date }[]>();
  for (const row of getEventRows(since, until, flowId, country)) {
    let trail = bySession.get(row.sessionId);
    if (!trail) bySession.set(row.sessionId, (trail = []));
    trail.push({ step: row.step, at: row.createdAt });
  }

  // Only failed pay submitters need their checkout looked up.
  const failureSessions: string[] = [];
  for (const [sessionId, trail] of bySession) {
    const steps = new Set(trail.map((t) => t.step));
    if (PAY_SUBMIT_STEPS.some((step) => steps.has(step)) && !paidTrial(steps)) failureSessions.push(sessionId);
  }
  const checkoutsBySession = new Map<string, { status: string; providerRef: string | null }>();
  for (let i = 0; i < failureSessions.length; i += ID_CHUNK) {
    const chkRows = db
      .select({
        funnelSessionId: checkouts.funnelSessionId,
        status: checkouts.status,
        providerRef: checkouts.providerRef,
        createdAt: checkouts.createdAt,
      })
      .from(checkouts)
      .where(inArray(checkouts.funnelSessionId, failureSessions.slice(i, i + ID_CHUNK)))
      .all();
    for (const c of chkRows) {
      if (!c.funnelSessionId) continue;
      const prev = checkoutsBySession.get(c.funnelSessionId);
      if (!prev) checkoutsBySession.set(c.funnelSessionId, c);
    }
  }

  const failures: PayFailureRow[] = [];
  for (const [sessionId, trail] of bySession) {
    const steps = new Set(trail.map((t) => t.step));
    if (!PAY_SUBMIT_STEPS.some((step) => steps.has(step))) continue; // not a pay-clicker
    if (paidTrial(steps)) continue; // paid — this panel is about the failures

    const outcome = classifyPayOutcome(steps);
    let id = outcome.id;
    const codes = outcome.codes;
    const submitAt = trail.find((t) => (PAY_SUBMIT_STEPS as string[]).includes(t.step))?.at;
    let code = codes.length ? outcomeCodeLabel(codes[0]) : null;

    const chk = checkoutsBySession.get(sessionId);

    if (id === "nosignal") {
      if (!chk) {
        code = "Брошено до создания сессии";
      } else if (chk.status === "paid" || chk.status === "fulfilled") {
        id = "unsettled";
        code = "Оплачено в Stripe (не отмечено в воронке)";
      } else if (chk.status === "expired" || steps.has("checkout_expired")) {
        code = "Сессия оплаты Stripe истекла";
      } else if (chk.status === "open") {
        code = steps.has("pay_tab_closed")
          ? "Вкладка закрыта во время обработки (сессия Stripe открыта)"
          : "Брошено на лету (сессия Stripe открыта)";
      } else if (chk.status === "failed") {
        code = "Оплата Stripe не прошла";
      } else if (steps.has("pay_tab_closed")) {
        code = "Вкладка закрыта во время обработки";
      }
    } else if (id === "error" && !code) {
      if (steps.has("pay_confirm_loaderror")) code = "Действия Stripe не загрузились";
      else if (steps.has("pay_card_loaderror")) code = "Stripe Element не загрузился";
      else if (steps.has("pay_confirm_unknown")) code = "Нераспознанный ответ Stripe";
      else if (steps.has("pay_confirm_exception")) code = "Исключение оплаты на клиенте";
      else if (steps.has("pay_card_error")) code = "Ошибка обработки карты";
    }

    failures.push({
      sessionId,
      clickedAt: submitAt ?? trail[0].at,
      method: payMethod(steps),
      outcome: id,
      code,
      steps: [...trail]
        .filter((t) => isTrailStep(t.step))
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .slice(0, PAY_FAILURE_TRAIL_CAP),
    });
  }

  failures.sort((a, b) => b.clickedAt.getTime() - a.clickedAt.getTime());
  return { rows: failures.slice(0, maxRows), total: failures.length, shown: Math.min(failures.length, maxRows) };
}

// ── Country Diagnostics & Geo Reporting ──────────────────────────────────────

export type CountryMetricRow = {
  country: string;
  name: string;
  visitors: number;
  completedQuiz: number;
  emailLeads: number;
  openedPayment: number;
  clickedPayment: number;
  boughtTrial: number;
  boughtUpsell: number;
  /** Distinct subscriptions with a paid, non-refunded renewal in the period (trial -> paid subscription). */
  renewedSubscriptions: number;
  completionRate: number | null;
  conversionRate: number | null;
  /** Upsell buyers / trial buyers. */
  upsellRate: number | null;
  /** Total of trial + upsell + renewal revenue. */
  revenueUsdCents: number;
  trialUsdCents: number;
  trialPaidCount: number;
  upsellUsdCents: number;
  upsellPaidCount: number;
  renewalUsdCents: number;
  renewalPaidCount: number;
};

export type CountryDiagnostics = {
  allCountries: CountryMetricRow[];
  totalCountriesWithTraffic: number;
};

export function getAvailableCountries(): { code: string; name: string }[] {
  try {
    const rows = db
      .selectDistinct({ country: funnelEvents.country })
      .from(funnelEvents)
      .where(isNotNull(funnelEvents.country))
      .all();
    const checkoutRows = db
      .selectDistinct({ country: checkouts.country })
      .from(checkouts)
      .where(isNotNull(checkouts.country))
      .all();
    const renewalRows = db
      .selectDistinct({ country: subscriptionRenewals.country })
      .from(subscriptionRenewals)
      .where(isNotNull(subscriptionRenewals.country))
      .all();

    const displayNames = new Intl.DisplayNames(["ru"], { type: "region" });
    const codeSet = new Set<string>();
    for (const r of rows) if (r.country) codeSet.add(r.country);
    for (const r of checkoutRows) if (r.country) codeSet.add(r.country);
    for (const r of renewalRows) if (r.country) codeSet.add(r.country);

    return Array.from(codeSet)
      .map((code) => {
        let name = code;
        try {
          name = displayNames.of(code) || code;
        } catch {}
        return { code, name };
      })
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  } catch {
    return [];
  }
}

function normalizeCountry(code: string | null | undefined): string | null {
  const value = code?.trim().toUpperCase();
  return value && /^[A-Z]{2}$/.test(value) ? value : null;
}

function rememberSessionCountry(
  map: Map<string, string>,
  sessionId: string,
  country: string | null | undefined,
  prefer: boolean,
) {
  const code = normalizeCountry(country);
  if (!code) return;
  if (prefer || !map.has(sessionId)) map.set(sessionId, code);
}

/** One country per quiz session, preferring the first-step country, then any later event. */
function fillSessionCountries(sessionIds: string[], firstStepId: string, map: Map<string, string>) {
  const missing = sessionIds.filter((id) => id && !map.has(id));
  for (let i = 0; i < missing.length; i += ID_CHUNK) {
    const chunk = missing.slice(i, i + ID_CHUNK);
    const rows = db
      .select({
        sessionId: funnelEvents.sessionId,
        step: funnelEvents.step,
        country: funnelEvents.country,
      })
      .from(funnelEvents)
      .where(and(inArray(funnelEvents.sessionId, chunk), isNotNull(funnelEvents.country)))
      .all();
    for (const row of rows) {
      rememberSessionCountry(map, row.sessionId, row.country, row.step === firstStepId || row.step === "q01");
    }
    for (const row of rows) rememberSessionCountry(map, row.sessionId, row.country, false);
  }
}

export function countryDiagnosticsReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
): CountryDiagnostics {
  const steps = getFlowSteps(flowId);
  const firstStepId = steps.length ? steps[0].id : "q01";

  const eventBounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowCondition(filterFlow(flowId)),
  ].filter((b) => b !== null);

  const eventQuery = db
    .select({
      sessionId: funnelEvents.sessionId,
      step: funnelEvents.step,
      country: funnelEvents.country,
    })
    .from(funnelEvents);
  const eventRows = (eventBounds.length ? eventQuery.where(and(...eventBounds)) : eventQuery).all();

  const sessionCountry = new Map<string, string>();
  for (const row of eventRows) {
    rememberSessionCountry(sessionCountry, row.sessionId, row.country, row.step === firstStepId || row.step === "q01");
  }
  for (const row of eventRows) rememberSessionCountry(sessionCountry, row.sessionId, row.country, false);
  fillSessionCountries(
    [...new Set(eventRows.map((row) => row.sessionId))],
    firstStepId,
    sessionCountry,
  );

  const countryStepSessions = new Map<string, Map<string, Set<string>>>();
  const clickSessions = new Map<string, Set<string>>();
  for (const row of eventRows) {
    const country = sessionCountry.get(row.sessionId);
    if (!country) continue;
    let stepsForCountry = countryStepSessions.get(country);
    if (!stepsForCountry) countryStepSessions.set(country, (stepsForCountry = new Map()));
    let sessions = stepsForCountry.get(row.step);
    if (!sessions) stepsForCountry.set(row.step, (sessions = new Set()));
    sessions.add(row.sessionId);
    if (PAYMENT_CLICK_STEPS.includes(row.step)) {
      let clickers = clickSessions.get(country);
      if (!clickers) clickSessions.set(country, (clickers = new Set()));
      clickers.add(row.sessionId);
    }
  }

  const countrySteps = new Map<string, Map<string, number>>();
  for (const [country, stepsForCountry] of countryStepSessions) {
    const counts = new Map<string, number>();
    for (const [step, sessions] of stepsForCountry) counts.set(step, sessions.size);
    countrySteps.set(country, counts);
  }
  const clickMap = new Map([...clickSessions].map(([country, sessions]) => [country, sessions.size]));

  const revBounds = [
    inArray(checkouts.status, ["paid", "fulfilled"]),
    since ? gte(checkouts.createdAt, since) : null,
    until ? lt(checkouts.createdAt, until) : null,
    sessionsForFlow(flowId) ? inArray(checkouts.funnelSessionId, sessionsForFlow(flowId)!) : null,
  ].filter((b) => b !== null);

  const revRows = db
    .select({
      id: checkouts.id,
      country: checkouts.country,
      funnelSessionId: checkouts.funnelSessionId,
      kind: checkouts.kind,
      amountCents: checkouts.amountCents,
      currency: checkouts.currency,
      checkoutRefundedAt: checkouts.refundedAt,
      refundedAt: reportPurchases.refundedAt,
    })
    .from(checkouts)
    .leftJoin(reportPurchases, eq(reportPurchases.checkoutId, checkouts.id))
    .where(and(...revBounds))
    .all();

  type RevBucket = {
    trialUsdCents: number;
    trialPaidCount: number;
    upsellUsdCents: number;
    upsellPaidCount: number;
    renewalUsdCents: number;
    renewalPaidCount: number;
  };
  const revMap = new Map<string, RevBucket>();
  const bucketFor = (country: string): RevBucket => {
    let b = revMap.get(country);
    if (!b) {
      b = {
        trialUsdCents: 0,
        trialPaidCount: 0,
        upsellUsdCents: 0,
        upsellPaidCount: 0,
        renewalUsdCents: 0,
        renewalPaidCount: 0,
      };
      revMap.set(country, b);
    }
    return b;
  };

  // The reportPurchases join can repeat a checkout; count each once and treat it as refunded if any row is.
  const uniqueCheckouts = new Map<string, (typeof revRows)[number]>();
  for (const r of revRows) {
    const existing = uniqueCheckouts.get(r.id);
    if (!existing) uniqueCheckouts.set(r.id, r);
    else if (r.refundedAt != null) existing.refundedAt = r.refundedAt;
  }
  fillSessionCountries(
    [...uniqueCheckouts.values()].map((r) => r.funnelSessionId).filter((id): id is string => !!id),
    firstStepId,
    sessionCountry,
  );
  for (const r of uniqueCheckouts.values()) {
    if (r.refundedAt != null || r.checkoutRefundedAt != null) continue;
    const country =
      (r.funnelSessionId ? sessionCountry.get(r.funnelSessionId) : undefined) ?? normalizeCountry(r.country);
    if (!country) continue;
    const b = bucketFor(country);
    const usdCents = toUsdCents(r.amountCents, r.currency);
    if (r.kind === "report") {
      b.upsellPaidCount += 1;
      if (usdCents != null) b.upsellUsdCents += usdCents;
    } else {
      b.trialPaidCount += 1;
      if (usdCents != null) b.trialUsdCents += usdCents;
    }
  }

  const renewalRevBounds = [
    eq(subscriptionRenewals.status, "paid"),
    isNull(subscriptionRenewals.refundedAt),
    since ? gte(subscriptionRenewals.paidAt, since) : null,
    until ? lt(subscriptionRenewals.paidAt, until) : null,
    sessionsForFlow(flowId)
      ? inArray(
          subscriptionRenewals.checkoutId,
          db
            .select({ id: checkouts.id })
            .from(checkouts)
            .where(inArray(checkouts.funnelSessionId, sessionsForFlow(flowId)!)),
        )
      : null,
  ].filter((b) => b !== null);

  const renewalRevRows = db
    .select({
      country: subscriptionRenewals.country,
      checkoutCountry: checkouts.country,
      funnelSessionId: checkouts.funnelSessionId,
      subscriptionId: subscriptionRenewals.subscriptionId,
      amountCents: subscriptionRenewals.amountCents,
      currency: subscriptionRenewals.currency,
    })
    .from(subscriptionRenewals)
    .leftJoin(checkouts, eq(subscriptionRenewals.checkoutId, checkouts.id))
    .where(and(...renewalRevBounds))
    .all();

  fillSessionCountries(
    renewalRevRows.map((r) => r.funnelSessionId).filter((id): id is string => !!id),
    firstStepId,
    sessionCountry,
  );

  const renewedSubs = new Map<string, Set<string>>();
  for (const r of renewalRevRows) {
    const country =
      (r.funnelSessionId ? sessionCountry.get(r.funnelSessionId) : undefined) ??
      normalizeCountry(r.country) ??
      normalizeCountry(r.checkoutCountry);
    if (!country) continue;
    const b = bucketFor(country);
    b.renewalPaidCount += 1;
    let subs = renewedSubs.get(country);
    if (!subs) renewedSubs.set(country, (subs = new Set()));
    subs.add(r.subscriptionId);
    const usdCents = toUsdCents(r.amountCents, r.currency);
    if (usdCents != null) b.renewalUsdCents += usdCents;
  }

  const displayNames = new Intl.DisplayNames(["ru"], { type: "region" });
  const allCountryCodes = new Set([...countrySteps.keys(), ...revMap.keys()]);

  const allCountries: CountryMetricRow[] = Array.from(allCountryCodes).map((code) => {
    const sMap = countrySteps.get(code) ?? new Map();
    const visitors = sMap.get(firstStepId) ?? sMap.get("q01") ?? 0;
    const completedQuiz = sMap.get("analyzing") ?? 0;
    const emailLeads = sMap.get("email") ?? 0;
    const openedPayment = sMap.get("checkout") ?? 0;
    const clickedPayment = clickMap.get(code) ?? 0;
    const rev = revMap.get(code);
    // Count paid checkouts (not "trial" funnel sessions) so the number matches the revenue it adds up to.
    const boughtTrial = rev?.trialPaidCount ?? 0;
    const boughtUpsell = rev?.upsellPaidCount ?? 0;
    const trialUsdCents = rev?.trialUsdCents ?? 0;
    const upsellUsdCents = rev?.upsellUsdCents ?? 0;
    const renewalUsdCents = rev?.renewalUsdCents ?? 0;
    const revenueUsdCents = trialUsdCents + upsellUsdCents + renewalUsdCents;

    let name = code;
    try {
      name = displayNames.of(code) || code;
    } catch {}

    return {
      country: code,
      name,
      visitors,
      completedQuiz,
      emailLeads,
      openedPayment,
      clickedPayment,
      boughtTrial,
      boughtUpsell,
      completionRate: shareOf(completedQuiz, visitors),
      conversionRate: shareOf(boughtTrial, visitors),
      upsellRate: shareOf(boughtUpsell, boughtTrial),
      renewedSubscriptions: renewedSubs.get(code)?.size ?? 0,
      revenueUsdCents,
      trialUsdCents,
      trialPaidCount: rev?.trialPaidCount ?? 0,
      upsellUsdCents,
      upsellPaidCount: rev?.upsellPaidCount ?? 0,
      renewalUsdCents,
      renewalPaidCount: rev?.renewalPaidCount ?? 0,
    };
  });

  allCountries.sort((a, b) => b.visitors - a.visitors || b.boughtTrial - a.boughtTrial);

  const countriesWithVisitors = allCountries.filter((c) => c.visitors > 0);

  return {
    allCountries,
    totalCountriesWithTraffic: countriesWithVisitors.length,
  };
}
