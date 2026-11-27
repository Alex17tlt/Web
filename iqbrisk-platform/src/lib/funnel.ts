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

export function funnelReport(since: Date | null): FunnelRow[] {
  const query = db.select({ step: funnelEvents.step, people: count() }).from(funnelEvents);
  const counts = (since ? query.where(gte(funnelEvents.createdAt, since)) : query).groupBy(funnelEvents.step).all();
  const byStep = new Map(counts.map((row) => [row.step, row.people]));

  const known = new Set(FUNNEL_STEPS.map((step) => step.id));
  const ordered = [
    ...FUNNEL_STEPS.map((step) => ({ id: step.id, label: step.label })),
    ...counts
      .map((row) => row.step)
      .filter((step) => !known.has(step))
      .sort()
      .map((step) => ({ id: step, label: step })),
  ];

  const baseline = ordered.length ? (byStep.get(ordered[0].id) ?? 0) : 0;
  return ordered.map((step) => {
    const people = byStep.get(step.id) ?? 0;
    return {
      id: step.id,
      label: step.label,
      people,
      continued: baseline === 0 ? null : (people / baseline) * 100,
    };
  });
}
