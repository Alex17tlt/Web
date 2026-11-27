import { count, gte } from "drizzle-orm";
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

const PAY_METHODS = [
  { id: "apple", label: "Apple Pay" },
  { id: "google", label: "Google Pay" },
  { id: "card", label: "Card" },
] as const;

function stepCounts(since: Date | null) {
  const query = db.select({ step: funnelEvents.step, people: count() }).from(funnelEvents);
  const counts = (since ? query.where(gte(funnelEvents.createdAt, since)) : query).groupBy(funnelEvents.step).all();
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

/** First time this browser reaches this step. Repeats are ignored. */
export function recordFunnelStep(sessionId: string, step: string) {
  db.insert(funnelEvents)
    .values({ id: crypto.randomUUID(), sessionId, step })
    .onConflictDoNothing({ target: [funnelEvents.sessionId, funnelEvents.step] })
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
export function funnelReport(since: Date | null): FunnelRow[] {
  const byStep = stepCounts(since);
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

function methodRows(prefix: string, byStep: Map<string, number>, baseline: number, withGap: boolean): FunnelRow[] {
  const rows = PAY_METHODS.map((method) => {
    const people = byStep.get(`${prefix}_${method.id}`) ?? 0;
    return { id: `${prefix}_${method.id}`, label: method.label, people, continued: shareOf(people, baseline) };
  });
  if (!withGap) return rows;
  const known = rows.reduce((sum, row) => sum + row.people, 0);
  const missing = baseline - known;
  if (missing <= 0) return rows;
  return [...rows, { id: `${prefix}_unrecorded`, label: "Not recorded", people: missing, continued: shareOf(missing, baseline) }];
}

/** Clicks, then the method Stripe charged for the trial and the upsell. */
export function paymentMethodReport(since: Date | null): PaymentMethodGroup[] {
  const byStep = stepCounts(since);
  const opened = byStep.get("checkout") ?? 0;
  const trial = byStep.get("trial") ?? 0;
  const upsell = byStep.get("upsell") ?? 0;
  return [
    {
      id: "clicks",
      title: "Clicked a method",
      note: "Share of people who opened payment",
      rows: methodRows("pay_click", byStep, opened, false),
    },
    {
      id: "trial",
      title: "Bought the trial with",
      note: "Share of people who bought the trial",
      rows: methodRows("trial", byStep, trial, true),
    },
    {
      id: "upsell",
      title: "Bought the upsell with",
      note: "Share of people who bought the upsell",
      rows: methodRows("upsell", byStep, upsell, true),
    },
  ];
}
