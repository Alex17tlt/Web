import { and, count, countDistinct, eq, gt, gte, inArray, isNotNull, isNull, lt, lte } from "drizzle-orm";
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
import { getFlowSteps, getQuizFlows } from "./quiz-flows";

export const FUNNEL_STEPS = getFlowSteps("default");

const STEP = /^[a-z0-9_-]{1,40}$/;
const SESSION = /^[A-Za-z0-9-]{8,80}$/;

/** Duration row. Kept out of FUNNEL_STEPS so it does not change the main drop-off counts. */
export const CHECKOUT_TIME_STEP = "checkout_time";
export const MAX_CHECKOUT_SECONDS = 30 * 60;

const TIME_BUCKETS: { id: string; label: string; from: number; to: number }[] = [
  { id: "under10", label: "Under 10 seconds", from: 0, to: 10 },
  { id: "s10", label: "10–30 seconds", from: 10, to: 30 },
  { id: "s30", label: "30–60 seconds", from: 30, to: 60 },
  { id: "m1", label: "1–3 minutes", from: 60, to: 181 },
  { id: "over3", label: "Over 3 minutes", from: 181, to: MAX_CHECKOUT_SECONDS + 1 },
];

const PAY_METHODS = [
  { id: "apple", label: "Apple Pay" },
  { id: "google", label: "Google Pay" },
  { id: "card", label: "Card" },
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
};

export function resolveDateBounds(params: {
  range?: string | null;
  from?: string | null;
  to?: string | null;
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
    let label = `${sKey} → ${eKey} (UTC+3)`;
    if (sKey === eKey) {
      label = sKey === todayStr ? `Today (${sKey}, UTC+3)` : sKey === yesterdayStr ? `Yesterday (${sKey}, UTC+3)` : `${sKey} (UTC+3)`;
    }
    return {
      since: start,
      until: nextUtcDay(end),
      range: null,
      fromKey: sKey,
      toKey: eKey,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: label,
      isCustom: true,
    };
  }

  const r = params.range;

  if (r === "today") {
    return {
      since: today,
      until: nextUtcDay(today),
      range: "today",
      fromKey: todayStr,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Today (${todayStr}, UTC+3)`,
      isCustom: false,
    };
  }

  if (r === "yesterday") {
    return {
      since: yesterday,
      until: today,
      range: "yesterday",
      fromKey: yesterdayStr,
      toKey: yesterdayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Yesterday (${yesterdayStr}, UTC+3)`,
      isCustom: false,
    };
  }

  if (r === "7") {
    const sevenDaysAgo = new Date(today.getTime() - 6 * 86_400_000);
    const sevenKey = dayKey(sevenDaysAgo);
    return {
      since: sevenDaysAgo,
      until: nextUtcDay(today),
      range: "7",
      fromKey: sevenKey,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Last 7 days (${sevenKey} → ${todayStr}, UTC+3)`,
      isCustom: false,
    };
  }

  if (r === "30") {
    const thirtyDaysAgo = new Date(today.getTime() - 29 * 86_400_000);
    const thirtyKey = dayKey(thirtyDaysAgo);
    return {
      since: thirtyDaysAgo,
      until: nextUtcDay(today),
      range: "30",
      fromKey: thirtyKey,
      toKey: todayStr,
      todayKey: todayStr,
      yesterdayKey: yesterdayStr,
      displayLabel: `Last 30 days (${thirtyKey} → ${todayStr}, UTC+3)`,
      isCustom: false,
    };
  }

  // "all" or default
  return {
    since: null,
    until: null,
    range: "all",
    fromKey: "",
    toKey: "",
    todayKey: todayStr,
    yesterdayKey: yesterdayStr,
    displayLabel: "All time (UTC+3)",
    isCustom: false,
  };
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

function stepCounts(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  const query = db.select({ step: funnelEvents.step, people: count() }).from(funnelEvents);
  const bounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowId && flowId !== "all" ? eq(funnelEvents.flow, flowId) : null,
    country && country !== "all" ? eq(funnelEvents.country, country) : null,
  ].filter((bound) => bound !== null);
  const counts = (bounds.length ? query.where(and(...bounds)) : query).groupBy(funnelEvents.step).all();
  const map = new Map(counts.map((row) => [row.step, row.people]));

  // Distinct visitors who clicked ANY payment method (Apple Pay, Google Pay, or Card)
  const clickBounds = [
    inArray(funnelEvents.step, PAYMENT_CLICK_STEPS),
    ...bounds,
  ];
  const clickRow = db
    .select({ people: countDistinct(funnelEvents.sessionId) })
    .from(funnelEvents)
    .where(and(...clickBounds))
    .all();
  map.set("pay_click", clickRow[0]?.people ?? 0);

  return map;
}

function shareOf(people: number, baseline: number): number | null {
  return baseline === 0 ? null : (people / baseline) * 100;
}

/** Steps a session reached, keyed by session id. One row per (session, step) so this is a set. */
function stepsBySession(since: Date | null, until: Date | null, flowId?: string | null, country?: string | null) {
  const bounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowId && flowId !== "all" ? eq(funnelEvents.flow, flowId) : null,
    country && country !== "all" ? eq(funnelEvents.country, country) : null,
  ].filter((bound) => bound !== null);
  const query = db.select({ sessionId: funnelEvents.sessionId, step: funnelEvents.step }).from(funnelEvents);
  const rows = (bounds.length ? query.where(and(...bounds)) : query).all();
  const map = new Map<string, Set<string>>();
  for (const row of rows) {
    let steps = map.get(row.sessionId);
    if (!steps) map.set(row.sessionId, (steps = new Set()));
    steps.add(row.step);
  }
  return map;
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
  /** Drop-off rate from immediately preceding step (0–100%). Null on the first step or when previous had 0 people. */
  dropFromPrev?: number | null;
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

/** Screen order for the selected flow (or default). */
export function funnelReport(since: Date | null, until: Date | null = null, flowId?: string | null, country?: string | null): FunnelRow[] {
  const byStep = stepCounts(since, until, flowId, country);
  const steps = getFlowSteps(flowId);
  const baseline = steps.length ? (byStep.get(steps[0].id) ?? 0) : 0;
  let prevPeople: number | null = null;
  return steps.map((step, idx) => {
    const people = byStep.get(step.id) ?? 0;
    let dropFromPrev: number | null = null;
    if (idx > 0 && prevPeople !== null && prevPeople > 0) {
      const drop = ((prevPeople - people) / prevPeople) * 100;
      dropFromPrev = Math.max(0, Math.min(100, Math.round(drop * 10) / 10));
    }
    prevPeople = people;
    return {
      id: step.id,
      label: step.label,
      people,
      continued: shareOf(people, baseline),
      dropFromPrev,
    };
  });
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
    { id: "visitors", label: "Visitors", people: visitors },
    { id: "completed", label: "Completed Quiz", people: completedQuiz },
    { id: "email", label: "Email Leads", people: emailLeads },
    { id: "checkout", label: "Viewed Options", people: openedPayment },
    { id: "pay_click", label: "Clicked Method", people: clickedPayment },
    { id: "trial", label: "Trial Bought", people: boughtTrial },
    { id: "upsell", label: "Booster Upsell", people: boughtUpsell },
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
  openedPayment: number;
  clickedPayment: number;
  boughtTrial: number;
  boughtUpsell: number;
  completionRate: number | null;
  conversionRate: number | null;
};

/** Summary metrics comparison across all active test variants. */
export function funnelComparisonReport(since: Date | null, until: Date | null = null, country?: string | null): FlowComparisonRow[] {
  const flows = getQuizFlows();
  return Object.values(flows).map((flow) => {
    const byStep = stepCounts(since, until, flow.id, country);
    const steps = getFlowSteps(flow.id);
    const firstStepId = steps.length ? steps[0].id : "";
    const visitors = firstStepId ? (byStep.get(firstStepId) ?? 0) : 0;
    const completedQuiz = byStep.get("analyzing") ?? 0;
    const emailLeads = byStep.get("email") ?? 0;
    const openedPayment = byStep.get("checkout") ?? 0;
    const clickedPayment = byStep.get("pay_click") ?? 0;
    const boughtTrial = byStep.get("trial") ?? 0;
    const boughtUpsell = byStep.get("upsell") ?? 0;

    return {
      flowId: flow.id,
      name: flow.name,
      visitors,
      completedQuiz,
      emailLeads,
      openedPayment,
      clickedPayment,
      boughtTrial,
      boughtUpsell,
      completionRate: shareOf(completedQuiz, visitors),
      conversionRate: shareOf(boughtTrial, visitors),
    };
  });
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

function formatDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  const total = Math.round(seconds);
  if (total < 60) return `${total} ${total === 1 ? "second" : "seconds"}`;
  const minutes = Math.floor(total / 60);
  const rem = total % 60;
  const minuteLabel = `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  if (!rem) return minuteLabel;
  return `${minuteLabel} ${rem} ${rem === 1 ? "second" : "seconds"}`;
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
  const flowFilter = flowId && flowId !== "all" ? [eq(funnelEvents.flow, flowId)] : [];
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
    flowId && flowId !== "all"
      ? inArray(
          checkouts.funnelSessionId,
          db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(eq(funnelEvents.flow, flowId)),
        )
      : null,
    country && country !== "all" ? eq(checkouts.country, country) : null,
  ].filter((filter) => filter !== null);

  const rows = db
    .select({
      id: checkouts.id,
      email: checkouts.email,
      kind: checkouts.kind,
      amountCents: checkouts.amountCents,
      currency: checkouts.currency,
      refundedAt: reportPurchases.refundedAt,
    })
    .from(checkouts)
    .leftJoin(reportPurchases, eq(reportPurchases.checkoutId, checkouts.id))
    .where(and(...filters))
    .all();

  const charges = new Map<string, { email: string; kind: "subscription" | "report"; amountCents: number; currency: string; refunded: boolean }>();
  for (const row of rows) {
    const existing = charges.get(row.id);
    if (!existing) {
      charges.set(row.id, {
        email: row.email.trim().toLowerCase(),
        kind: row.kind,
        amountCents: row.amountCents,
        currency: row.currency,
        refunded: row.refundedAt != null,
      });
    } else if (row.refundedAt != null) {
      existing.refunded = true;
    }
  }

  const renewalFilters = [
    eq(subscriptionRenewals.status, "paid"),
    isNull(subscriptionRenewals.refundedAt),
    since ? gte(subscriptionRenewals.paidAt, since) : null,
    until ? lt(subscriptionRenewals.paidAt, until) : null,
    country && country !== "all" ? eq(subscriptionRenewals.country, country) : null,
    flowId && flowId !== "all"
      ? inArray(
          subscriptionRenewals.checkoutId,
          db
            .select({ id: checkouts.id })
            .from(checkouts)
            .where(
              inArray(
                checkouts.funnelSessionId,
                db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(eq(funnelEvents.flow, flowId)),
              ),
            ),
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
  if (!flowId || flowId === "all") return null;
  return inArray(
    checkouts.funnelSessionId,
    db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(eq(funnelEvents.flow, flowId)),
  );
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
    note = `Showing the last ${DYNAMICS_MAX_DAYS} days.`;
  } else {
    if (start.getTime() > end.getTime()) [start, end] = [end, start];
    const span = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
    if (span > DYNAMICS_MAX_DAYS) {
      start = new Date(end.getTime() - (DYNAMICS_MAX_DAYS - 1) * DAY_MS);
      note = `Showing the last ${DYNAMICS_MAX_DAYS} days of the selected range.`;
    } else if (span < DYNAMICS_MIN_DAYS) {
      start = new Date(end.getTime() - (DYNAMICS_MIN_DAYS - 1) * DAY_MS);
      note = `Showing ${DYNAMICS_MIN_DAYS} days up to ${dayKey(end)} so there is a trend to read.`;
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
      title: "Selected a payment method",
      note: "% of checkout visitors who clicked or opened each payment option",
      rows: PAY_METHODS.map((method) => ({
        id: `pay_click_${method.id}`,
        label: method.label,
        people: clicks[method.id] ?? 0,
        continued: shareOf(clicks[method.id] ?? 0, opened),
      })),
    },
    {
      id: "trial",
      title: "Bought the trial with",
      note: "% of trial buyers who paid with each method",
      rows: methodRows("trial", byStep, trial),
    },
    {
      id: "upsell",
      title: "Bought the upsell with",
      note: "% of trial buyers who also bought the upsell",
      rows: methodRows("upsell", byStep, trial),
    },
    {
      id: "trial-declined",
      title: "Trial declined or blocked",
      note: "% of checkout visitors whose payment attempt was declined or blocked (includes retries)",
      rows: [countRow("pay_declined", "Any method", byStep, opened), ...methodRows("pay_declined", byStep, opened)],
    },
    {
      id: "upsell-declined",
      title: "Upsell declined or blocked",
      note: "% of trial buyers whose upsell attempt was declined or blocked",
      rows: [countRow("upsell_declined", "Card", byStep, trial)],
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
  incomplete_number: "Incomplete card number",
  invalid_number: "Invalid card number",
  incomplete_cvc: "Incomplete CVC code",
  invalid_cvc: "Invalid CVC code",
  incomplete_expiry: "Incomplete expiration date",
  invalid_expiry_year_past: "Card expired (year in past)",
  invalid_expiry_month_past: "Card expired (month in past)",
  incomplete_postal_code: "Incomplete ZIP / Postal code",
  invalid_postal_code: "Invalid ZIP / Postal code",
  invalid_email: "Invalid email address",
  incomplete_card: "Incomplete card details",
};

const DECLINE_LABELS: Record<string, string> = {
  insufficient_funds: "Insufficient funds in account",
  card_declined: "Card declined by issuing bank",
  do_not_honor: "Do not honor (card issuer blocked)",
  expired_card: "Card expired",
  incorrect_cvc: "Incorrect CVC security code",
  incorrect_number: "Incorrect card number",
  processing_error: "Temporary bank processing error",
  authentication_required: "3D Secure / SCA verification failed",
  payment_intent_authentication_failure: "3D Secure verification failed",
  generic_decline: "Generic bank decline",
  highest_risk_level: "Blocked by fraud prevention (Radar)",
  stolen_card: "Stolen card report",
  lost_card: "Lost card report",
  test_mode_decline: "Test mode card decline",
};

/** Generic Stripe error codes that surface on the pay-confirm path (err_* steps). */
const ERR_LABELS: Record<string, string> = {
  api_connection_error: "Stripe network connection error",
  api_error: "Stripe API error",
  rate_limit_error: "Stripe rate limit hit",
  invalid_request_error: "Invalid request to Stripe",
  webhook_signature_verification_failed: "Webhook signature mismatch",
  idempotency_error: "Duplicate payment request",
  charge_already_captured: "Charge already captured",
  card_declined: "Card declined by issuing bank",
  expired_card: "Card expired",
  incorrect_cvc: "Incorrect CVC security code",
  incorrect_number: "Incorrect card number",
  incorrect_zip: "Incorrect ZIP / postal code",
  payment_intent_authentication_failure: "3D Secure verification failed",
  processing_error: "Temporary bank processing error",
  actions_missing: "Stripe actions unavailable",
  confirm_unknown: "Unrecognized Stripe response",
  confirm_exception: "Client payment exception",
  card_load_error: "Stripe Element failed to load",
  tab_closed_during_pay: "Tab closed during processing",
  abandoned_open: "Abandoned (Stripe session open)",
  session_expired: "Stripe checkout session expired",
  no_checkout_row: "Abandoned before session created",
  paid_unmarked: "Paid on Stripe (unmarked in funnel)",
  checkout_failed: "Stripe checkout failed",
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

function getTelemetryEpoch(): Date | null {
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
}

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
      label: "Opened Card",
      sublabel: "Stripe card form actually opened",
      people: openedCard,
    },
    {
      id: "ready",
      stepId: "pay_card_ready",
      label: "Form Loaded",
      sublabel: "Stripe element ready & interactive",
      people: cardReady,
    },
    {
      id: "focus",
      stepId: "pay_card_focus",
      label: "Focused Input",
      sublabel: "Tapped/clicked inside a card field",
      people: cardFocus,
    },
    {
      id: "typing",
      stepId: "pay_card_typing",
      label: "Started Typing",
      sublabel: "Entered at least one card digit",
      people: cardTyping,
    },
    {
      id: "complete",
      stepId: "pay_card_complete",
      label: "Valid Card",
      sublabel: "All fields valid and complete",
      people: cardComplete,
    },
    {
      id: "submit",
      stepId: "pay_card_submit",
      label: "Clicked Pay",
      sublabel: "Pay pressed after the card was valid",
      people: cardSubmit,
    },
    {
      id: "paid",
      stepId: "trial_card",
      label: "Trial Paid",
      sublabel: "Successfully authorized & bought trial",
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
              ? `${loadErrors} Stripe Element load failure(s) recorded. Review client error logs below.`
              : "The Stripe element was opened but never became ready, and no load error was recorded.";
        } else if (s.id === "focus") {
          insight = "Users opened the card form but left without touching any input. This points to hesitation over the $39.99/mo rebill terms or not having their physical card handy.";
        } else if (s.id === "typing") {
          insight = "Users tapped inside a card field but never typed. Likely checked for browser autofill or hesitated upon seeing the inputs.";
        } else if (s.id === "complete") {
          insight = "Users started typing but abandoned before completing all fields (number, expiry, CVC). Review the validation errors below.";
        } else if (s.id === "submit") {
          insight = "Users filled out valid card details, but never clicked 'Pay'. Check if the submit button was covered by a mobile virtual keyboard or cold feet before confirmation.";
        } else if (s.id === "paid") {
          insight = "Users clicked 'Pay', but the transaction was declined or failed. Review the bank decline reasons and submit validation errors below.";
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
  paid: "Paid the trial",
  declined: "Declined by bank",
  blocked: "Blocked by form",
  unsettled: "Confirmed, never settled",
  error: "Payment error",
  threeds: "3DS challenge abandoned",
  nosignal: "True no-signal",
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
  const bounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowId && flowId !== "all" ? eq(funnelEvents.flow, flowId) : null,
    country && country !== "all" ? eq(funnelEvents.country, country) : null,
  ].filter((bound) => bound !== null);
  const query = db
    .select({ sessionId: funnelEvents.sessionId, step: funnelEvents.step, createdAt: funnelEvents.createdAt })
    .from(funnelEvents);
  const rows = (bounds.length ? query.where(and(...bounds)) : query).all();

  // Session → time-ordered steps (createdAt kept: the table answers "when did what happen")
  const bySession = new Map<string, { step: string; at: Date }[]>();
  for (const row of rows) {
    let trail = bySession.get(row.sessionId);
    if (!trail) bySession.set(row.sessionId, (trail = []));
    trail.push({ step: row.step, at: row.createdAt });
  }

  const sessionIds = [...bySession.keys()];
  const checkoutsBySession = new Map<string, { status: string; providerRef: string | null }>();
  if (sessionIds.length > 0) {
    const chkRows = db
      .select({
        funnelSessionId: checkouts.funnelSessionId,
        status: checkouts.status,
        providerRef: checkouts.providerRef,
        createdAt: checkouts.createdAt,
      })
      .from(checkouts)
      .where(inArray(checkouts.funnelSessionId, sessionIds))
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
        code = "Abandoned before session created";
      } else if (chk.status === "paid" || chk.status === "fulfilled") {
        id = "unsettled";
        code = "Paid on Stripe (unmarked in funnel)";
      } else if (chk.status === "expired" || steps.has("checkout_expired")) {
        code = "Stripe checkout session expired";
      } else if (chk.status === "open") {
        code = steps.has("pay_tab_closed")
          ? "Tab closed during processing (Stripe session open)"
          : "Abandoned in-flight (Stripe session open)";
      } else if (chk.status === "failed") {
        code = "Stripe checkout failed";
      } else if (steps.has("pay_tab_closed")) {
        code = "Tab closed during processing";
      }
    } else if (id === "error" && !code) {
      if (steps.has("pay_confirm_loaderror")) code = "Stripe actions failed to load";
      else if (steps.has("pay_card_loaderror")) code = "Stripe Element failed to load";
      else if (steps.has("pay_confirm_unknown")) code = "Unrecognized Stripe response";
      else if (steps.has("pay_confirm_exception")) code = "Client checkout exception";
      else if (steps.has("pay_card_error")) code = "Card processing error";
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
  completionRate: number | null;
  conversionRate: number | null;
  revenueUsdCents: number;
};

export type CountryDiagnostics = {
  bestConverting: CountryMetricRow[];
  worstConverting: CountryMetricRow[];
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

    const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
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
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function countryDiagnosticsReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
): CountryDiagnostics {
  const bounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowId && flowId !== "all" ? eq(funnelEvents.flow, flowId) : null,
    isNotNull(funnelEvents.country),
  ].filter((b) => b !== null);

  const rows = db
    .select({
      country: funnelEvents.country,
      step: funnelEvents.step,
      sessions: countDistinct(funnelEvents.sessionId),
    })
    .from(funnelEvents)
    .where(and(...bounds))
    .groupBy(funnelEvents.country, funnelEvents.step)
    .all();

  const clickRows = db
    .select({
      country: funnelEvents.country,
      sessions: countDistinct(funnelEvents.sessionId),
    })
    .from(funnelEvents)
    .where(and(inArray(funnelEvents.step, PAYMENT_CLICK_STEPS), ...bounds))
    .groupBy(funnelEvents.country)
    .all();
  const clickMap = new Map(clickRows.map((r) => [r.country, r.sessions]));

  const revBounds = [
    inArray(checkouts.status, ["paid", "fulfilled"]),
    since ? gte(checkouts.createdAt, since) : null,
    until ? lt(checkouts.createdAt, until) : null,
    flowId && flowId !== "all"
      ? inArray(
          checkouts.funnelSessionId,
          db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(eq(funnelEvents.flow, flowId)),
        )
      : null,
    isNotNull(checkouts.country),
  ].filter((b) => b !== null);

  const revRows = db
    .select({
      country: checkouts.country,
      amountCents: checkouts.amountCents,
      currency: checkouts.currency,
      refundedAt: reportPurchases.refundedAt,
    })
    .from(checkouts)
    .leftJoin(reportPurchases, eq(reportPurchases.checkoutId, checkouts.id))
    .where(and(...revBounds))
    .all();

  const revMap = new Map<string, number>();
  for (const r of revRows) {
    if (r.refundedAt != null) continue;
    const usdCents = toUsdCents(r.amountCents, r.currency);
    if (usdCents != null) {
      revMap.set(r.country!, (revMap.get(r.country!) ?? 0) + usdCents);
    }
  }

  const renewalRevBounds = [
    eq(subscriptionRenewals.status, "paid"),
    isNull(subscriptionRenewals.refundedAt),
    since ? gte(subscriptionRenewals.paidAt, since) : null,
    until ? lt(subscriptionRenewals.paidAt, until) : null,
    isNotNull(subscriptionRenewals.country),
    flowId && flowId !== "all"
      ? inArray(
          subscriptionRenewals.checkoutId,
          db
            .select({ id: checkouts.id })
            .from(checkouts)
            .where(
              inArray(
                checkouts.funnelSessionId,
                db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(eq(funnelEvents.flow, flowId)),
              ),
            ),
        )
      : null,
  ].filter((b) => b !== null);

  const renewalRevRows = db
    .select({
      country: subscriptionRenewals.country,
      amountCents: subscriptionRenewals.amountCents,
      currency: subscriptionRenewals.currency,
    })
    .from(subscriptionRenewals)
    .where(and(...renewalRevBounds))
    .all();

  for (const r of renewalRevRows) {
    if (!r.country) continue;
    const usdCents = toUsdCents(r.amountCents, r.currency);
    if (usdCents != null) {
      revMap.set(r.country, (revMap.get(r.country) ?? 0) + usdCents);
    }
  }

  const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
  const countrySteps = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (!r.country) continue;
    let sMap = countrySteps.get(r.country);
    if (!sMap) countrySteps.set(r.country, (sMap = new Map()));
    sMap.set(r.step, r.sessions);
  }

  const allCountryCodes = new Set([...countrySteps.keys(), ...revMap.keys()]);
  const steps = getFlowSteps(flowId);
  const firstStepId = steps.length ? steps[0].id : "q01";

  const allCountries: CountryMetricRow[] = Array.from(allCountryCodes).map((code) => {
    const sMap = countrySteps.get(code) ?? new Map();
    const visitors = sMap.get(firstStepId) ?? sMap.get("q01") ?? 0;
    const completedQuiz = sMap.get("analyzing") ?? 0;
    const emailLeads = sMap.get("email") ?? 0;
    const openedPayment = sMap.get("checkout") ?? 0;
    const clickedPayment = clickMap.get(code) ?? 0;
    const boughtTrial = sMap.get("trial") ?? 0;
    const boughtUpsell = sMap.get("upsell") ?? 0;
    const revenueUsdCents = revMap.get(code) ?? 0;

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
      revenueUsdCents,
    };
  });

  allCountries.sort((a, b) => b.visitors - a.visitors || b.boughtTrial - a.boughtTrial);

  const countriesWithVisitors = allCountries.filter((c) => c.visitors > 0);
  const bestConverting = [...countriesWithVisitors]
    .filter((c) => (c.conversionRate ?? 0) > 0)
    .sort((a, b) => (b.conversionRate ?? 0) - (a.conversionRate ?? 0) || b.boughtTrial - a.boughtTrial)
    .slice(0, 5);

  const worstConverting = [...countriesWithVisitors]
    .filter((c) => c.boughtTrial === 0 || (c.conversionRate ?? 0) < 5)
    .sort((a, b) => b.visitors - a.visitors || (a.conversionRate ?? 0) - (b.conversionRate ?? 0))
    .slice(0, 5);

  return {
    bestConverting,
    worstConverting,
    allCountries,
    totalCountriesWithTraffic: countriesWithVisitors.length,
  };
}
