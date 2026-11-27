import { count, gte } from "drizzle-orm";
import { db } from "@/db";
import { funnelEvents } from "@/db/schema";

/** Quiz screen order, then the payment sheet and completed payments. Ids match `S` in public/test/index.html. */
export const FUNNEL_STEPS: { id: string; label: string }[] = [
  { id: "q01", label: "Question 1" },
  { id: "mword", label: "Remember a word" },
  { id: "q02", label: "Question 2" },
  { id: "q03", label: "Question 3" },
  { id: "q04", label: "Question 4" },
  { id: "q05", label: "Question 5" },
  { id: "mnum1", label: "Remember numbers" },
  { id: "q06", label: "Question 6" },
  { id: "q07", label: "Question 7" },
  { id: "q08", label: "Question 8" },
  { id: "lk1", label: "Agreement" },
  { id: "q09", label: "Question 9" },
  { id: "q10", label: "Question 10" },
  { id: "q11", label: "Question 11" },
  { id: "q12", label: "Question 12" },
  { id: "q13", label: "Question 13" },
  { id: "mnum2", label: "Remember numbers (2)" },
  { id: "q14", label: "Question 14" },
  { id: "q15", label: "Question 15" },
  { id: "q16", label: "Question 16" },
  { id: "q17", label: "Question 17" },
  { id: "q18", label: "Question 18" },
  { id: "half", label: "Halfway" },
  { id: "q19", label: "Question 19" },
  { id: "lk2", label: "Agreement (2)" },
  { id: "q20", label: "Question 20" },
  { id: "mshp", label: "Remember shapes" },
  { id: "q21", label: "Question 21" },
  { id: "q22", label: "Question 22" },
  { id: "q23", label: "Question 23" },
  { id: "q24", label: "Question 24" },
  { id: "q25", label: "Question 25" },
  { id: "q26", label: "Question 26" },
  { id: "form", label: "Profile taking shape" },
  { id: "q27", label: "Question 27" },
  { id: "mnum3", label: "Remember numbers (3)" },
  { id: "q28", label: "Question 28" },
  { id: "q29", label: "Question 29" },
  { id: "q30", label: "Question 30" },
  { id: "q31", label: "Question 31" },
  { id: "q32", label: "Question 32" },
  { id: "q33", label: "Question 33" },
  { id: "q34", label: "Question 34" },
  { id: "almost", label: "Almost there" },
  { id: "lk3", label: "Agreement (3)" },
  { id: "lk4", label: "Agreement (4)" },
  { id: "edu", label: "Education" },
  { id: "confirm", label: "Confirm answers" },
  { id: "email", label: "Email" },
  { id: "analyzing", label: "Analyzing" },
  { id: "offer", label: "Offer" },
  { id: "checkout", label: "Opened payment" },
  { id: "trial", label: "Bought the trial" },
  { id: "upsell", label: "Bought the upsell" },
  { id: "dashboard", label: "Logged into the dashboard" },
];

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
  /** People on the previous step who never reached this one. Null on the first row. */
  dropped: number | null;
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
  let previous: number | null = null;
  return ordered.map((step) => {
    const people = byStep.get(step.id) ?? 0;
    const row: FunnelRow = {
      id: step.id,
      label: step.label,
      people,
      continued: baseline === 0 ? null : (people / baseline) * 100,
      dropped: previous === null ? null : Math.max(0, previous - people),
    };
    previous = people;
    return row;
  });
}
