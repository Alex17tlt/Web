import { and, count, eq, gte, isNotNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { funnelEvents } from "@/db/schema";
import quizFile from "../../content/quiz.json";

const SCREEN_LABELS: Record<string, string> = {
  mword: "Remember a word",
  mnum1: "Remember numbers",
  lk1: "Agreement",
  mnum2: "Remember numbers (2)",
  half: "Halfway",
  lk2: "Agreement (2)",
  mshp: "Remember shapes",
  form: "Profile taking shape",
  mnum3: "Remember numbers (3)",
  almost: "Almost there",
  lk3: "Agreement (3)",
  lk4: "Agreement (4)",
  edu: "Education",
  confirm: "Confirm answers",
  email: "Email",
  analyzing: "Analyzing",
  offer: "Offer",
  checkout: "Opened payment",
  trial: "Bought the trial",
  upsell: "Bought the upsell",
  dashboard: "Logged into the dashboard",
};

/** Always after the quiz, even though they are not in content/quiz.json `order`. */
const AFTER_QUIZ = ["email", "analyzing", "offer", "checkout", "trial", "upsell", "dashboard"];

type QuizFile = { order?: string[]; questions?: { id: string }[] };
const QUIZ_FILE = quizFile as QuizFile;

/** Screen order from content/quiz.json, then the payment steps. */
export const FUNNEL_STEPS: { id: string; label: string }[] = (() => {
  const questions = new Set((QUIZ_FILE.questions ?? []).map((q) => q.id));
  const seen = new Set<string>();
  const steps: { id: string; label: string }[] = [];
  let n = 0;
  for (const id of QUIZ_FILE.order ?? []) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (questions.has(id)) {
      n += 1;
      steps.push({ id, label: `Question ${n}` });
    } else {
      steps.push({ id, label: SCREEN_LABELS[id] ?? id });
    }
  }
  for (const id of AFTER_QUIZ) {
    if (seen.has(id)) continue;
    seen.add(id);
    steps.push({ id, label: SCREEN_LABELS[id] ?? id });
  }
  return steps;
})();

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

function stepCounts(since: Date | null, until: Date | null) {
  const query = db.select({ step: funnelEvents.step, people: count() }).from(funnelEvents);
  const bounds = [
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
  ].filter((bound) => bound !== null);
  const counts = (bounds.length ? query.where(and(...bounds)) : query).groupBy(funnelEvents.step).all();
  return new Map(counts.map((row) => [row.step, row.people]));
}

function shareOf(people: number, baseline: number): number | null {
  return baseline === 0 ? null : (people / baseline) * 100;
}

export function funnelSessionOk(sessionId: string) {
  return SESSION.test(sessionId);
}

export function funnelStepOk(sessionId: string, step: string) {
  return funnelSessionOk(sessionId) && STEP.test(step);
}

/** First time this browser reaches this step. Repeats are ignored, and existing rows are left as they are. */
export function recordFunnelStep(sessionId: string, step: string) {
  if (step === CHECKOUT_TIME_STEP) return;
  db.insert(funnelEvents)
    .values({ id: crypto.randomUUID(), sessionId, step })
    .onConflictDoNothing({ target: [funnelEvents.sessionId, funnelEvents.step] })
    .run();
}

/** Latest time this browser kept the checkout form open. Replaces only the checkout_time row. */
export function recordCheckoutTime(sessionId: string, seconds: number) {
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > MAX_CHECKOUT_SECONDS) return;
  const now = new Date();
  db.insert(funnelEvents)
    .values({ id: crypto.randomUUID(), sessionId, step: CHECKOUT_TIME_STEP, value: seconds, createdAt: now })
    .onConflictDoUpdate({
      target: [funnelEvents.sessionId, funnelEvents.step],
      set: { value: seconds, createdAt: now },
    })
    .run();
}

export type FunnelRow = {
  id: string;
  label: string;
  people: number;
  /** Share of the first step who reached this one, 0–100+. Null when nobody reached the first step. */
  continued: number | null;
};

/** Current quiz order only. A question taken out of `order` is not listed, even if older visits stored it. */
export function funnelReport(since: Date | null, until: Date | null = null): FunnelRow[] {
  const byStep = stepCounts(since, until);
  const baseline = FUNNEL_STEPS.length ? (byStep.get(FUNNEL_STEPS[0].id) ?? 0) : 0;
  return FUNNEL_STEPS.map((step) => {
    const people = byStep.get(step.id) ?? 0;
    return {
      id: step.id,
      label: step.label,
      people,
      continued: shareOf(people, baseline),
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
export function checkoutFormReport(since: Date | null, until: Date | null = null): CheckoutFormReport {
  const byStep = stepCounts(since, until);
  const opened = byStep.get("checkout") ?? 0;
  const bounds = dateBounds(since, until);
  const filters = [eq(funnelEvents.step, CHECKOUT_TIME_STEP), isNotNull(funnelEvents.value), ...bounds];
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

/** Clicks, the method Stripe charged, then refusals of the trial and the upsell. */
export function paymentMethodReport(since: Date | null, until: Date | null = null): PaymentMethodGroup[] {
  const byStep = stepCounts(since, until);
  const opened = byStep.get("checkout") ?? 0;
  const trial = byStep.get("trial") ?? 0;
  const upsell = byStep.get("upsell") ?? 0;
  return [
    {
      id: "clicks",
      title: "Clicked a method",
      note: "Share of people who opened payment",
      rows: methodRows("pay_click", byStep, opened),
    },
    {
      id: "trial",
      title: "Bought the trial with",
      note: "Share of people who bought the trial",
      rows: methodRows("trial", byStep, trial),
    },
    {
      id: "upsell",
      title: "Bought the upsell with",
      note: "Share of people who bought the upsell",
      rows: methodRows("upsell", byStep, upsell),
    },
    {
      id: "trial-declined",
      title: "Trial declined or blocked",
      note: "Share of people who opened payment. Counted once, including people who later paid.",
      rows: [countRow("pay_declined", "Any method", byStep, opened), ...methodRows("pay_declined", byStep, opened)],
    },
    {
      id: "upsell-declined",
      title: "Upsell declined or blocked",
      note: "Share of people who bought the trial. Counted once, including people who later bought the upsell.",
      rows: [countRow("upsell_declined", "Card", byStep, trial)],
    },
  ];
}
