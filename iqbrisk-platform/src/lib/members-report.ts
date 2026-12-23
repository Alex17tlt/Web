import { cache as requestCache } from "react";
import { and, count, eq, gt, gte, inArray, lt, lte, max, min, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, checkouts, funnelEvents, gameResults, memberActivity, quizAttempts, subscriptions, users, xpEvents } from "@/db/schema";
import { ANALYTICS_TZ_OFFSET_MS, dayKey, dynamicsWindow, nextUtcDay } from "@/lib/funnel";
import { getQuizFlows, storedFlowCacheKey } from "@/lib/quiz-flows";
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

export type MembersOverview = Pick<MembersReport, "activeMembers" | "byStatus" | "engagement" | "time">;
export type MembersDead = MembersReport["dead"];

type Range = { since: Date | null; until: Date | null };

const ID_CHUNK = 500;

function rangeFilters(col: Parameters<typeof gte>[0], { since, until }: Range) {
  return [since ? gte(col, since) : undefined, until ? lt(col, until) : undefined].filter((f) => f !== undefined);
}

function* chunks<T>(items: readonly T[], size = ID_CHUNK): Generator<T[]> {
  for (let i = 0; i < items.length; i += size) yield items.slice(i, i + size);
}

function normalizeFlowId(flowId?: string | null): string | null {
  const key = storedFlowCacheKey(flowId);
  return key || null;
}

function memberMatchesFlowKey(memberFlow: string | null | undefined, flowKey: string) {
  if (!flowKey) return true;
  return Boolean(memberFlow && flowKey.split(",").includes(memberFlow));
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

/**
 * Attributes each user's latest subscription to a quiz flow ("default", "quiz", etc.), or null when unknown.
 * Primary source: checkouts.funnelSessionId -> funnel_events.flow (earliest event wins).
 * Fallback: checkouts.attemptId -> quiz_attempts.quizVersion (only if it matches a configured flow).
 */
export const loadMemberFlows = requestCache((): Map<string, string | null> => {
  const latest = loadLatestSubscriptions();
  const checkoutIds = [...new Set([...latest.values()].map((sub) => sub.checkoutId).filter((id): id is string => !!id))];

  const checkoutInfo = new Map<string, { funnelSessionId: string | null; quizVersion: string | null }>();
  for (const part of chunks(checkoutIds)) {
    const rows = db
      .select({
        id: checkouts.id,
        funnelSessionId: checkouts.funnelSessionId,
        quizVersion: quizAttempts.quizVersion,
      })
      .from(checkouts)
      .leftJoin(quizAttempts, eq(quizAttempts.id, checkouts.attemptId))
      .where(inArray(checkouts.id, part))
      .all();
    for (const row of rows) {
      checkoutInfo.set(row.id, { funnelSessionId: row.funnelSessionId, quizVersion: row.quizVersion });
    }
  }

  const sessionIds = [...new Set([...checkoutInfo.values()].map((info) => info.funnelSessionId).filter((id): id is string => !!id))];
  const sessionFlows = new Map<string, { flow: string; firstAt: number }>();
  for (const part of chunks(sessionIds)) {
    const rows = db
      .select({
        sessionId: funnelEvents.sessionId,
        flow: funnelEvents.flow,
        firstAt: min(funnelEvents.createdAt),
      })
      .from(funnelEvents)
      .where(inArray(funnelEvents.sessionId, part))
      .groupBy(funnelEvents.sessionId, funnelEvents.flow)
      .all();
    for (const row of rows) {
      const at = row.firstAt instanceof Date ? row.firstAt.getTime() : Number(row.firstAt ?? Infinity);
      const prev = sessionFlows.get(row.sessionId);
      if (!prev || at < prev.firstAt) sessionFlows.set(row.sessionId, { flow: row.flow, firstAt: at });
    }
  }

  const knownFlows = getQuizFlows();
  const byUser = new Map<string, string | null>();
  for (const [userId, sub] of latest) {
    const info = sub.checkoutId ? checkoutInfo.get(sub.checkoutId) : undefined;
    if (!info) {
      byUser.set(userId, null);
      continue;
    }
    const sessionFlow = info.funnelSessionId ? sessionFlows.get(info.funnelSessionId)?.flow : undefined;
    if (sessionFlow) {
      byUser.set(userId, sessionFlow);
    } else if (info.quizVersion && info.quizVersion in knownFlows) {
      byUser.set(userId, info.quizVersion);
    } else {
      byUser.set(userId, null);
    }
  }
  return byUser;
});

/** Active members and their status counts, shared by the overview, dead and level sections. */
const loadMembership = requestCache((flowKey = "") => {
  const flows = flowKey ? loadMemberFlows() : null;
  const byStatus: Record<string, number> = {};
  const active = new Set<string>();
  for (const [userId, sub] of loadLatestSubscriptions()) {
    if (!hasAccess(sub)) continue;
    if (flows && !memberMatchesFlowKey(flows.get(userId), flowKey)) continue;
    active.add(userId);
    byStatus[sub.status] = (byStatus[sub.status] ?? 0) + 1;
  }
  return { active, activeIds: [...active], byStatus };
});

const loadTrackingSince = requestCache(
  () => db.select({ day: min(memberActivity.day) }).from(memberActivity).get()?.day ?? null,
);

function gamesInRange(ids: readonly string[], range: Range) {
  const byUser = new Map<string, number>();
  for (const part of chunks(ids)) {
    const rows = db
      .select({ userId: gameResults.userId, n: count() })
      .from(gameResults)
      .where(and(inArray(gameResults.userId, part), ...rangeFilters(gameResults.createdAt, range)))
      .groupBy(gameResults.userId)
      .all();
    for (const row of rows) byUser.set(row.userId, row.n);
  }
  return byUser;
}

function activityInRange(ids: readonly string[], range: Range) {
  const byUser = new Map<string, { tests: number; lessons: number }>();
  for (const part of chunks(ids)) {
    const rows = db
      .select({ userId: activityLog.userId, kind: activityLog.kind, n: count() })
      .from(activityLog)
      .where(and(inArray(activityLog.userId, part), ...rangeFilters(activityLog.createdAt, range)))
      .groupBy(activityLog.userId, activityLog.kind)
      .all();
    for (const row of rows) {
      const entry = byUser.get(row.userId) ?? { tests: 0, lessons: 0 };
      if (row.kind === "test") entry.tests = row.n;
      else entry.lessons = row.n;
      byUser.set(row.userId, entry);
    }
  }
  return byUser;
}

/** Overview: active count, statuses, engagement and time on platform inside the range. */
export function membersOverview(since: Date | null, until: Date | null, flowId?: string | null): MembersOverview {
  const { active, activeIds, byStatus } = loadMembership(normalizeFlowId(flowId) ?? "");
  const range = { since, until };

  const games = gamesInRange(activeIds, range);
  const activity = activityInRange(activeIds, range);

  const engagement = { games: 0, tests: 0, lessons: 0, none: 0 };
  for (const userId of active) {
    const e = classifyEngagement({
      games: games.get(userId) ?? 0,
      tests: activity.get(userId)?.tests ?? 0,
      lessons: activity.get(userId)?.lessons ?? 0,
    });
    if (e.games) engagement.games++;
    if (e.tests) engagement.tests++;
    if (e.lessons) engagement.lessons++;
    if (e.none) engagement.none++;
  }

  // Time on platform inside the range (days are UTC+3 keys, like the rest of analytics).
  const fromKey = since ? dayKey(since) : null;
  const toKey = until ? dayKey(new Date(until.getTime() - 1)) : null;
  const timeRows: { userId: string; seconds: number; days: number }[] = [];
  for (const part of chunks(activeIds)) {
    const bounds = [
      inArray(memberActivity.userId, part),
      fromKey ? gte(memberActivity.day, fromKey) : undefined,
      toKey ? lte(memberActivity.day, toKey) : undefined,
    ].filter((bound) => bound !== undefined);
    timeRows.push(
      ...db
        .select({
          userId: memberActivity.userId,
          seconds: sql<number>`sum(${memberActivity.seconds})`,
          days: sql<number>`sum(case when ${memberActivity.seconds} > 0 then 1 else 0 end)`,
        })
        .from(memberActivity)
        .where(and(...bounds))
        .groupBy(memberActivity.userId)
        .all(),
    );
  }

  return {
    activeMembers: active.size,
    byStatus,
    engagement,
    time: { ...summarizeTime(timeRows), trackingSince: loadTrackingSince() },
  };
}

/** Dead tiers: last activity is ever, not limited to the range. */
export function membersDeadReport(now = new Date(), flowId?: string | null): MembersDead {
  const { active, activeIds } = loadMembership(normalizeFlowId(flowId) ?? "");
  const lastActivity = new Map<string, number>();
  const bump = (userId: string, at: Date | null) => {
    if (at && at.getTime() > (lastActivity.get(userId) ?? 0)) lastActivity.set(userId, at.getTime());
  };
  const seen = new Map<string, Date | null>();
  for (const part of chunks(activeIds)) {
    for (const r of db
      .select({ userId: gameResults.userId, at: max(gameResults.createdAt) })
      .from(gameResults)
      .where(inArray(gameResults.userId, part))
      .groupBy(gameResults.userId)
      .all()) {
      bump(r.userId, r.at);
    }
    for (const r of db
      .select({ userId: activityLog.userId, at: max(activityLog.createdAt) })
      .from(activityLog)
      .where(inArray(activityLog.userId, part))
      .groupBy(activityLog.userId)
      .all()) {
      bump(r.userId, r.at);
    }
    for (const u of db
      .select({ id: users.id, seenAt: users.dashboardSeenAt })
      .from(users)
      .where(inArray(users.id, part))
      .all()) {
      seen.set(u.id, u.seenAt);
    }
  }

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
  return dead;
}

/** Levels: bring the XP ledger up to date in one batch first (it is backfilled lazily), then sum. */
export function membersLevelsReport(flowId?: string | null): { activeMembers: number; levels: LevelRow[] } {
  const { activeIds } = loadMembership(normalizeFlowId(flowId) ?? "");
  syncXpAll(activeIds);
  const xpTotals = new Map<string, number>();
  for (const part of chunks(activeIds)) {
    for (const row of db
      .select({ userId: xpEvents.userId, total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
      .from(xpEvents)
      .where(inArray(xpEvents.userId, part))
      .groupBy(xpEvents.userId)
      .all()) {
      xpTotals.set(row.userId, row.total);
    }
  }
  return {
    activeMembers: activeIds.length,
    levels: levelDistribution(activeIds.map((id) => xpTotals.get(id) ?? 0), levelForXp, LEVEL_THRESHOLDS),
  };
}

/** Members = users whose latest subscription still grants access. */
export function membersReport(since: Date | null, until: Date | null, now = new Date(), flowId?: string | null): MembersReport {
  const overview = membersOverview(since, until, flowId);
  return {
    ...overview,
    dead: membersDeadReport(now, flowId),
    levels: membersLevelsReport(flowId).levels,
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

/** UTC+3 calendar day of a millisecond timestamp, as YYYY-MM-DD. */
function sqlDay(col: typeof gameResults.createdAt | typeof activityLog.createdAt) {
  return sql<string>`date(cast((${col} + ${ANALYTICS_TZ_OFFSET_MS}) / 1000 as integer), 'unixepoch')`;
}

/**
 * Per-day member series for the sparkline cards. Uses the latest subscription per user, so a member who
 * canceled and later subscribed again is absent from the earlier stretch. One pass, not one report per day.
 */
export function membersDynamics(from?: string | null, to?: string | null, flowId?: string | null): MembersDynamics {
  const normalizedFlow = normalizeFlowId(flowId);
  const { start, end, note } = dynamicsWindow(from, to);
  const until = nextUtcDay(end);
  const latest = loadLatestSubscriptions();
  const flows = normalizedFlow ? loadMemberFlows() : null;

  const dayMs = 86_400_000;
  const startMs = start.getTime();
  const days: string[] = [];
  for (let t = startMs; t <= end.getTime(); t += dayMs) days.push(dayKey(new Date(t)));
  const numDays = days.length;

  // Add each overlapping subscription only to the days it covers, instead of
  // checking every subscription for every day.
  const membersByDay: Set<string>[] = days.map(() => new Set<string>());
  for (const sub of latest.values()) {
    if (flows && !memberMatchesFlowKey(flows.get(sub.userId), normalizedFlow ?? "")) continue;
    const endAt = sub.status === "canceled" ? (sub.canceledAt ?? sub.currentPeriodEnd) : sub.currentPeriodEnd;
    const first = Math.max(0, Math.floor((sub.createdAt.getTime() - startMs) / dayMs));
    const lastExclusive = Math.min(numDays, Math.ceil((endAt.getTime() - startMs) / dayMs));
    for (let i = first; i < lastExclusive; i++) membersByDay[i].add(sub.userId);
  }

  const relevant = new Set<string>();
  for (const set of membersByDay) for (const id of set) relevant.add(id);
  const relevantIds = [...relevant];

  const gamesByDay = new Map<string, Set<string>>();
  const testsByDay = new Map<string, Set<string>>();
  const lessonsByDay = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, day: string, userId: string) => {
    const set = map.get(day) ?? new Set<string>();
    set.add(userId);
    map.set(day, set);
  };

  const minutesByDay = new Map<string, Map<string, number>>();
  const startKey = dayKey(start);
  const endKey = dayKey(end);

  for (const part of chunks(relevantIds)) {
    const gameDay = sqlDay(gameResults.createdAt);
    for (const row of db
      .select({ userId: gameResults.userId, day: gameDay })
      .from(gameResults)
      .where(and(inArray(gameResults.userId, part), gte(gameResults.createdAt, start), lt(gameResults.createdAt, until)))
      .groupBy(gameResults.userId, gameDay)
      .all()) {
      add(gamesByDay, row.day, row.userId);
    }

    const activityDay = sqlDay(activityLog.createdAt);
    for (const row of db
      .select({ userId: activityLog.userId, kind: activityLog.kind, day: activityDay })
      .from(activityLog)
      .where(and(inArray(activityLog.userId, part), gte(activityLog.createdAt, start), lt(activityLog.createdAt, until)))
      .groupBy(activityLog.userId, activityLog.kind, activityDay)
      .all()) {
      add(row.kind === "test" ? testsByDay : lessonsByDay, row.day, row.userId);
    }

    for (const row of db
      .select({ userId: memberActivity.userId, day: memberActivity.day, seconds: memberActivity.seconds })
      .from(memberActivity)
      .where(
        and(
          inArray(memberActivity.userId, part),
          gte(memberActivity.day, startKey),
          lte(memberActivity.day, endKey),
          gt(memberActivity.seconds, 0),
        ),
      )
      .all()) {
      const day = minutesByDay.get(row.day) ?? new Map<string, number>();
      day.set(row.userId, (day.get(row.userId) ?? 0) + row.seconds / 60);
      minutesByDay.set(row.day, day);
    }
  }

  const series: MembersDynamics["series"] = {
    activeMembers: [],
    gameRate: [],
    testRate: [],
    lessonRate: [],
    avgMinutes: [],
    medianMinutes: [],
  };
  for (let i = 0; i < numDays; i++) {
    const key = days[i];
    const members = membersByDay[i];
    const tracked = [...(minutesByDay.get(key)?.entries() ?? [])].filter(([userId]) => members.has(userId)).map(([, minutes]) => minutes);
    series.activeMembers.push(members.size);
    series.gameRate.push(dayRate(gamesByDay.get(key), members));
    series.testRate.push(dayRate(testsByDay.get(key), members));
    series.lessonRate.push(dayRate(lessonsByDay.get(key), members));
    series.avgMinutes.push(tracked.length ? tracked.reduce((sum, n) => sum + n, 0) / tracked.length : null);
    series.medianMinutes.push(medianOf(tracked));
  }

  return { days, series, note, timeZone: "UTC+3" };
}
