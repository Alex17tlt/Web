import { and, count, gte, lt, max, min, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, gameResults, memberActivity, subscriptions, users, xpEvents } from "@/db/schema";
import { dayKey } from "@/lib/funnel";
import { LEVEL_THRESHOLDS, levelForXp } from "@/lib/game-results";
import {
  DEAD_GRACE_DAYS,
  LAPSE_DAYS,
  classifyDead,
  classifyEngagement,
  levelDistribution,
  summarizeTime,
  type LevelRow,
  type TimeSummary,
} from "@/lib/members-metrics";
import { hasAccess } from "@/lib/queries";
import { syncXp } from "@/lib/xp";

export type MembersReport = {
  activeMembers: number;
  /** Active members by subscription status. */
  byStatus: Record<string, number>;
  engagement: {
    games: number;
    tests: number;
    lessons: number;
    gamesAndTests: number;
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
    graceDays: number;
    lapseDays: number;
  };
  levels: LevelRow[];
};

type Range = { since: Date | null; until: Date | null };

function rangeFilters(col: Parameters<typeof gte>[0], { since, until }: Range) {
  return [since ? gte(col, since) : undefined, until ? lt(col, until) : undefined].filter((f) => f !== undefined);
}

/** Members = users whose latest subscription still grants access. Engagement and time use the date range. */
export function membersReport(since: Date | null, until: Date | null, now = new Date()): MembersReport {
  const range = { since, until };

  // Active members: latest subscription per user passes hasAccess (same rule as the member area).
  const latest = new Map<string, typeof subscriptions.$inferSelect>();
  for (const sub of db.select().from(subscriptions).all()) {
    const prev = latest.get(sub.userId);
    if (!prev || sub.createdAt.getTime() > prev.createdAt.getTime()) latest.set(sub.userId, sub);
  }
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

  const engagement = { games: 0, tests: 0, lessons: 0, gamesAndTests: 0, none: 0 };
  for (const userId of active) {
    const e = classifyEngagement({
      games: gamesInRange.get(userId) ?? 0,
      tests: activityInRange.get(userId)?.tests ?? 0,
      lessons: activityInRange.get(userId)?.lessons ?? 0,
    });
    if (e.games) engagement.games++;
    if (e.tests) engagement.tests++;
    if (e.lessons) engagement.lessons++;
    if (e.gamesAndTests) engagement.gamesAndTests++;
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
  const dead = { pool: 0, neverStarted: 0, lapsed: 0, newlyJoined: 0, graceDays: DEAD_GRACE_DAYS, lapseDays: LAPSE_DAYS };
  for (const userId of active) {
    const last = lastActivity.get(userId);
    const cls = classifyDead({ dashboardSeenAt: seen.get(userId) ?? null, lastActivityAt: last ? new Date(last) : null, now });
    if (!cls) continue;
    dead.pool++;
    if (cls === "never_started") dead.neverStarted++;
    else if (cls === "lapsed") dead.lapsed++;
    else if (cls === "new") dead.newlyJoined++;
  }

  // Levels: bring each member's XP ledger up to date first (it is backfilled lazily), then sum.
  for (const userId of active) syncXp(userId);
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
