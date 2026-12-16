// Pure member-analytics helpers: no database, no server-only imports, so they are easy to test.

export const DAY_MS = 86_400_000;
/** A member who entered the dashboard less than this many days ago is "new", not "dead". */
export const DEAD_GRACE_DAYS = 3;
/** A member with no game/test/lesson for this many days has lapsed. */
export const LAPSE_DAYS = 14;

export type EngagementInput = { games: number; tests: number; lessons: number };

export type Engagement = {
  games: boolean;
  tests: boolean;
  lessons: boolean;
  none: boolean;
};

export function classifyEngagement({ games, tests, lessons }: EngagementInput): Engagement {
  return {
    games: games > 0,
    tests: tests > 0,
    lessons: lessons > 0,
    none: games + tests + lessons === 0,
  };
}

/** What Stripe says about one member we have marked past_due. */
export type PastDueLookup = {
  /** The subscription's status in Stripe right now. Null when Stripe could not be reached for this member. */
  stripeStatus: string | null;
  /** decline_code, else code, from the latest failed payment. Null when Stripe recorded none. */
  code: string | null;
  /** Stripe has no further retry scheduled. */
  noRetryLeft: boolean;
};

export type PastDueGroup = { key: string; count: number };

export type PastDueSummary = {
  total: number;
  /** Largest first. Keys: a Stripe decline/error code, "recovered", "unknown", "lookup_failed". */
  groups: PastDueGroup[];
  noRetryLeft: number;
};

/**
 * Buckets past-due members by why the charge failed.
 * "recovered" = Stripe no longer shows past_due, so our local status is stale and the member is not actually in trouble.
 */
export function summarizePastDue(rows: PastDueLookup[]): PastDueSummary {
  const counts = new Map<string, number>();
  let noRetryLeft = 0;
  for (const row of rows) {
    const key = row.stripeStatus === null ? "lookup_failed" : row.stripeStatus !== "past_due" ? "recovered" : (row.code ?? "unknown");
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (key !== "recovered" && key !== "lookup_failed" && row.noRetryLeft) noRetryLeft++;
  }
  const groups = [...counts.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  return { total: rows.length, groups, noRetryLeft };
}

/** null = not in scope (never entered the dashboard). */
export type DeadClass = "never_started" | "lapsed" | "alive" | "new" | null;

/**
 * Dead = entered the dashboard but is doing nothing.
 * "Activity" is a game, test or lesson completion. Merely browsing does not make a member alive.
 */
export function classifyDead(input: { dashboardSeenAt: Date | null; lastActivityAt: Date | null; now: Date }): DeadClass {
  const { dashboardSeenAt, lastActivityAt, now } = input;
  if (!dashboardSeenAt) return null;
  if (!lastActivityAt) {
    return now.getTime() - dashboardSeenAt.getTime() > DEAD_GRACE_DAYS * DAY_MS ? "never_started" : "new";
  }
  return now.getTime() - lastActivityAt.getTime() > LAPSE_DAYS * DAY_MS ? "lapsed" : "alive";
}

export type TimeRow = { seconds: number; days: number };

export type TimeSummary = {
  /** Members with at least one tracked second in the range. */
  trackedMembers: number;
  /** Average active minutes per member per day they were active. Null when nothing is tracked. */
  avgMinutesPerActiveDay: number | null;
  /** Average total active minutes per tracked member over the range. */
  avgMinutesPerMember: number | null;
  medianMinutesPerMember: number | null;
};

/**
 * Whether a subscription covered the half-open interval [dayStart, dayEnd).
 * Canceled rows end at canceledAt. Every other status keeps access until currentPeriodEnd,
 * including "canceling", which has already set canceledAt but has not ended yet.
 */
export function subscriptionCoversDay(
  sub: { status: string; createdAt: Date; canceledAt: Date | null; currentPeriodEnd: Date },
  dayStart: Date,
  dayEnd: Date,
): boolean {
  const end = sub.status === "canceled" ? (sub.canceledAt ?? sub.currentPeriodEnd) : sub.currentPeriodEnd;
  return sub.createdAt < dayEnd && end > dayStart;
}

export function summarizeTime(rows: TimeRow[]): TimeSummary {
  const tracked = rows.filter((r) => r.seconds > 0 && r.days > 0);
  if (!tracked.length) {
    return { trackedMembers: 0, avgMinutesPerActiveDay: null, avgMinutesPerMember: null, medianMinutesPerMember: null };
  }
  const totalSeconds = tracked.reduce((s, r) => s + r.seconds, 0);
  const totalDays = tracked.reduce((s, r) => s + r.days, 0);
  const perMember = tracked.map((r) => r.seconds / 60).sort((a, b) => a - b);
  const mid = Math.floor(perMember.length / 2);
  const median = perMember.length % 2 ? perMember[mid] : (perMember[mid - 1] + perMember[mid]) / 2;
  return {
    trackedMembers: tracked.length,
    avgMinutesPerActiveDay: totalSeconds / 60 / totalDays,
    avgMinutesPerMember: totalSeconds / 60 / tracked.length,
    medianMinutesPerMember: median,
  };
}

export type LevelDef = { level: number; title: string; minXp: number };
export type LevelRow = { level: number; title: string; count: number; reached: number };

/** Exact count per level, and how many members reached that level or higher. */
export function levelDistribution(totals: number[], levelOf: (xp: number) => LevelDef, levels: LevelDef[]): LevelRow[] {
  const counts = new Map<number, number>();
  for (const xp of totals) {
    const { level } = levelOf(xp);
    counts.set(level, (counts.get(level) ?? 0) + 1);
  }
  return levels.map((def) => ({
    level: def.level,
    title: def.title,
    count: counts.get(def.level) ?? 0,
    reached: [...counts.entries()].filter(([level]) => level >= def.level).reduce((s, [, n]) => s + n, 0),
  }));
}
