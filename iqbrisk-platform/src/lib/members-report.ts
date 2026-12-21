import { cache as requestCache } from "react";
import { and, count, gte, lt, lte, max, min, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, gameResults, memberActivity, subscriptions, users, xpEvents } from "@/db/schema";
import { dayKey, dynamicsWindow, nextUtcDay } from "@/lib/funnel";
import { LEVEL_THRESHOLDS, levelForXp } from "@/lib/game-results";
import {
  DEAD_GRACE_DAYS,
  LAPSE_DAYS,
  classifyDead,
  classifyEngagement,
  levelDistribution,
  subscriptionCoversDay,
  summarizeTime,
  type LevelRow,
  type TimeSummary,
} from "@/lib/members-metrics";
import { hasAccess } from "@/lib/queries";
import { syncXpAll } from "@/lib/xp";

export type MembersReport = {
  activeMembers: number;
  /** Active members by subscription status. */
  byStatus: Record<string, number>;
  engagement: {
    games: number;
    tests: number;
    lessons: number;
    none: number;
  };
  time: TimeSummary & { trackingSince: string | null };
  dead: {
    /** Active members who entered the dashboard. The pool the tiers are drawn from. */
    pool: number;
    neverStarted: number;
    lapsed: number;
    /** Entered the dashboard less than the grace period ago and have done nothing yet. */
    newlyJoined: number;
    /** Active members who have never opened the dashboard at all. Not dead by definition, but worth knowing. */
    neverEntered: number;
    graceDays: number;
    lapseDays: number;
  };
  levels: LevelRow[];
};

type Range = { since: Date | null; until: Date | null };

function rangeFilters(col: Parameters<typeof gte>[0], { since, until }: Range) {
  return [since ? gte(col, since) : undefined, until ? lt(col, until) : undefined].filter((f) => f !== undefined);
}

/** Latest subscription per user, loaded once per request and shared by report + dynamics. */
const loadLatestSubscriptions = requestCache(() => {
  const latest = new Map<string, typeof subscriptions.$inferSelect>();
  for (const sub of db.select().from(subscriptions).all()) {
    const prev = latest.get(sub.userId);
    if (!prev || sub.createdAt.getTime() > prev.createdAt.getTime()) latest.set(sub.userId, sub);
  }
  return latest;
});

/** Members = users whose latest subscription still grants access. Engagement and time use the date range. */
export function membersReport(since: Date | null, until: Date | null, now = new Date()): MembersReport {
  const range = { since, until };

  // Active members: latest subscription per user passes hasAccess (same rule as the member area).
  const latest = loadLatestSubscriptions();
  const byStatus: Record<string, number> = {};
  const active = new Set<string>();
  for (const [userId, sub] of latest) {
    if (!hasAccess(sub)) continue;
    active.add(userId);
    byStatus[sub.status] = (byStatus[sub.status] ?? 0) + 1;
  }

  // Engagement inside the range.
  const gamesInRange = new Map(
    db
      .select({ userId: gameResults.userId, n: count() })
      .from(gameResults)
      .where(and(...rangeFilters(gameResults.createdAt, range)))
      .groupBy(gameResults.userId)
      .all()
      .map((r) => [r.userId, r.n]),
  );
  const activityInRange = new Map<string, { tests: number; lessons: number }>();
  for (const r of db
    .select({ userId: activityLog.userId, kind: activityLog.kind, n: count() })
    .from(activityLog)
    .where(and(...rangeFilters(activityLog.createdAt, range)))
    .groupBy(activityLog.userId, activityLog.kind)
    .all()) {
    const row = activityInRange.get(r.userId) ?? { tests: 0, lessons: 0 };
    if (r.kind === "test") row.tests = r.n;
    else row.lessons = r.n;
    activityInRange.set(r.userId, row);
  }

  const engagement = { games: 0, tests: 0, lessons: 0, none: 0 };
  for (const userId of active) {
    const e = classifyEngagement({
      games: gamesInRange.get(userId) ?? 0,
      tests: activityInRange.get(userId)?.tests ?? 0,
      lessons: activityInRange.get(userId)?.lessons ?? 0,
    });
    if (e.games) engagement.games++;
    if (e.tests) engagement.tests++;
    if (e.lessons) engagement.lessons++;
    if (e.none) engagement.none++;
  }

  // Time on platform inside the range (days are UTC+3 keys, like the rest of analytics).
  const fromKey = since ? dayKey(since) : null;
  const toKey = until ? dayKey(new Date(until.getTime() - 1)) : null;
  const timeBounds = [
    fromKey ? sql`${memberActivity.day} >= ${fromKey}` : undefined,
    toKey ? sql`${memberActivity.day} <= ${toKey}` : undefined,
  ].filter((f) => f !== undefined);
  const timeRows = db
    .select({
      userId: memberActivity.userId,
      seconds: sql<number>`sum(${memberActivity.seconds})`,
      days: sql<number>`sum(case when ${memberActivity.seconds} > 0 then 1 else 0 end)`,
    })
    .from(memberActivity)
    .where(timeBounds.length ? and(...timeBounds) : undefined)
    .groupBy(memberActivity.userId)
    .all()
    .filter((r) => active.has(r.userId));
  const trackingSince = db.select({ day: min(memberActivity.day) }).from(memberActivity).get()?.day ?? null;

  // Dead tiers: last activity is ever, not limited to the range.
  const lastActivity = new Map<string, number>();
  const bump = (userId: string, at: Date | null) => {
    if (at && at.getTime() > (lastActivity.get(userId) ?? 0)) lastActivity.set(userId, at.getTime());
  };
  for (const r of db.select({ userId: gameResults.userId, at: max(gameResults.createdAt) }).from(gameResults).groupBy(gameResults.userId).all()) {
    bump(r.userId, r.at);
  }
  for (const r of db.select({ userId: activityLog.userId, at: max(activityLog.createdAt) }).from(activityLog).groupBy(activityLog.userId).all()) {
    bump(r.userId, r.at);
  }
  const seen = new Map(
    db
      .select({ id: users.id, seenAt: users.dashboardSeenAt })
      .from(users)
      .all()
      .map((u) => [u.id, u.seenAt]),
  );
  const dead = { pool: 0, neverStarted: 0, lapsed: 0, newlyJoined: 0, neverEntered: 0, graceDays: DEAD_GRACE_DAYS, lapseDays: LAPSE_DAYS };
  for (const userId of active) {
    const last = lastActivity.get(userId);
    const cls = classifyDead({ dashboardSeenAt: seen.get(userId) ?? null, lastActivityAt: last ? new Date(last) : null, now });
    if (!cls) {
      dead.neverEntered++;
      continue;
    }
    dead.pool++;
    if (cls === "never_started") dead.neverStarted++;
    else if (cls === "lapsed") dead.lapsed++;
    else if (cls === "new") dead.newlyJoined++;
  }

  // Levels: bring the XP ledger up to date in one batch first (it is backfilled lazily), then sum.
  syncXpAll(active);
  const xpTotals = new Map(
    db
      .select({ userId: xpEvents.userId, total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
      .from(xpEvents)
      .groupBy(xpEvents.userId)
      .all()
      .map((r) => [r.userId, r.total]),
  );
  const levels = levelDistribution([...active].map((id) => xpTotals.get(id) ?? 0), levelForXp, LEVEL_THRESHOLDS);

  return {
    activeMembers: active.size,
    byStatus,
    engagement,
    time: { ...summarizeTime(timeRows), trackingSince },
    dead,
    levels,
  };
}

export type MembersDynamics = {
  days: string[];
  series: {
    activeMembers: (number | null)[];
    gameRate: (number | null)[];
    testRate: (number | null)[];
    lessonRate: (number | null)[];
    avgMinutes: (number | null)[];
    medianMinutes: (number | null)[];
  };
  note: string | null;
  timeZone: "UTC+3";
};

function medianOf(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Share of that day's members who did the activity. Null when the day had no members. */
function dayRate(did: Set<string> | undefined, members: Set<string>): number | null {
  if (members.size === 0) return null;
  if (!did?.size) return 0;
  let n = 0;
  for (const id of did) if (members.has(id)) n++;
  return (n / members.size) * 100;
}

/**
 * Per-day member series for the sparkline cards. Uses the latest subscription per user, so a member who
 * canceled and later subscribed again is absent from the earlier stretch. One pass, not one report per day.
 */
export function membersDynamics(from?: string | null, to?: string | null): MembersDynamics {
  const { start, end, note } = dynamicsWindow(from, to);
  const until = nextUtcDay(end);

  const latest = loadLatestSubscriptions();

  const gamesByDay = new Map<string, Set<string>>();
  const testsByDay = new Map<string, Set<string>>();
  const lessonsByDay = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, day: string, userId: string) => {
    const set = map.get(day) ?? new Set<string>();
    set.add(userId);
    map.set(day, set);
  };
  for (const row of db
    .select({ userId: gameResults.userId, at: gameResults.createdAt })
    .from(gameResults)
    .where(and(gte(gameResults.createdAt, start), lt(gameResults.createdAt, until)))
    .all()) {
    add(gamesByDay, dayKey(row.at), row.userId);
  }
  for (const row of db
    .select({ userId: activityLog.userId, kind: activityLog.kind, at: activityLog.createdAt })
    .from(activityLog)
    .where(and(gte(activityLog.createdAt, start), lt(activityLog.createdAt, until)))
    .all()) {
    add(row.kind === "test" ? testsByDay : lessonsByDay, dayKey(row.at), row.userId);
  }

  const minutesByDay = new Map<string, Map<string, number>>();
  for (const row of db
    .select({ userId: memberActivity.userId, day: memberActivity.day, seconds: memberActivity.seconds })
    .from(memberActivity)
    .where(and(gte(memberActivity.day, dayKey(start)), lte(memberActivity.day, dayKey(end))))
    .all()) {
    if (row.seconds <= 0) continue;
    const day = minutesByDay.get(row.day) ?? new Map<string, number>();
    day.set(row.userId, (day.get(row.userId) ?? 0) + row.seconds / 60);
    minutesByDay.set(row.day, day);
  }

  const days: string[] = [];
  const series: MembersDynamics["series"] = {
    activeMembers: [],
    gameRate: [],
    testRate: [],
    lessonRate: [],
    avgMinutes: [],
    medianMinutes: [],
  };
  const dayMs = 86_400_000;
  for (let t = start.getTime(); t <= end.getTime(); t += dayMs) {
    const dayStart = new Date(t);
    const key = dayKey(dayStart);
    const members = new Set<string>();
    for (const sub of latest.values()) {
      if (subscriptionCoversDay(sub, dayStart, nextUtcDay(dayStart))) members.add(sub.userId);
    }
    const tracked = [...(minutesByDay.get(key)?.entries() ?? [])].filter(([userId]) => members.has(userId)).map(([, minutes]) => minutes);
    days.push(key);
    series.activeMembers.push(members.size);
    series.gameRate.push(dayRate(gamesByDay.get(key), members));
    series.testRate.push(dayRate(testsByDay.get(key), members));
    series.lessonRate.push(dayRate(lessonsByDay.get(key), members));
    series.avgMinutes.push(tracked.length ? tracked.reduce((sum, n) => sum + n, 0) / tracked.length : null);
    series.medianMinutes.push(medianOf(tracked));
  }

  return { days, series, note, timeZone: "UTC+3" };
}
