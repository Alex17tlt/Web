import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, gameResults, users } from "@/db/schema";
import { tzOffsetMinutes } from "@/lib/timezone";
import { ACTIVITY_XP, addXp } from "@/lib/xp";

export const DAY_MS = 86_400_000;

export function dateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Every UTC day on which the member played a game, finished a test, or completed a lesson. */
export function activeDateKeys(userId: string): Set<string> {
  const keys = new Set<string>();
  for (const r of db.select({ at: gameResults.createdAt }).from(gameResults).where(eq(gameResults.userId, userId)).all()) {
    keys.add(dateKey(r.at));
  }
  for (const r of db.select({ at: activityLog.createdAt }).from(activityLog).where(eq(activityLog.userId, userId)).all()) {
    keys.add(dateKey(r.at));
  }
  return keys;
}

/** Test slugs and lesson refs recorded since `since` (all time when omitted), newest first. */
export function activitySince(userId: string, since?: Date) {
  return db
    .select()
    .from(activityLog)
    .where(since ? and(eq(activityLog.userId, userId), gte(activityLog.createdAt, since)) : eq(activityLog.userId, userId))
    .orderBy(desc(activityLog.createdAt))
    .all();
}

/** The member's current UTC offset (minutes), from the timezone their browser last reported. Null if never seen. */
export function userTzOffset(userId: string): number | null {
  const row = db.select({ tz: users.timezone }).from(users).where(eq(users.id, userId)).get();
  return tzOffsetMinutes(row?.tz);
}

/** Records a finished test or completed lesson. Same ref within a minute counts once. */
export function recordActivity(userId: string, kind: "test" | "lesson", ref: string, score: number | null, pct: number | null = null) {
  const recent = db
    .select({ id: activityLog.id, at: activityLog.createdAt })
    .from(activityLog)
    .where(and(eq(activityLog.userId, userId), eq(activityLog.kind, kind), eq(activityLog.ref, ref)))
    .orderBy(desc(activityLog.createdAt))
    .limit(1)
    .get();
  if (recent && Date.now() - recent.at.getTime() < 60_000) return false;
  const id = crypto.randomUUID();
  db.insert(activityLog).values({ id, userId, kind, ref, score, pct, tzOffsetMin: userTzOffset(userId) }).run();
  addXp(userId, "activity", id, ACTIVITY_XP);
  return true;
}

export interface StreakResult {
  currentStreak: number;
  playedToday: boolean;
  streakAtRisk: boolean;
  longestStreak: number;
  /** A free freeze covered a missed day inside the current streak. */
  freezeUsed: boolean;
  /** A freeze can still cover one missed day (none used in the last 7 days). */
  freezeAvailable: boolean;
}

/**
 * Streak over active days. One free freeze: a single missed day is bridged when the previous
 * bridge is at least 7 days away. Missed days are never shown as a loss; they are just skipped.
 */
export function computeStreak(days: Set<string>, now = new Date()): StreakResult {
  const key = (offset: number) => dateKey(new Date(now.getTime() - offset * DAY_MS));
  const playedToday = days.has(key(0));
  let offset = playedToday ? 0 : 1;
  let current = 0;
  let lastBridge: number | null = null; // offset (days ago) of the most recent bridged day
  let freezeUsed = false;

  while (offset < 4000) {
    if (days.has(key(offset))) {
      current++;
      offset++;
    } else if (days.has(key(offset + 1)) && (lastBridge === null || offset - lastBridge >= 7)) {
      lastBridge = offset;
      freezeUsed = true;
      offset++; // skip the bridged day, it adds nothing to the count
    } else {
      break;
    }
  }

  const sorted = Array.from(days).sort();
  let longest = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    const gap = i === 0 ? 1 : Math.round((Date.parse(sorted[i]) - Date.parse(sorted[i - 1])) / DAY_MS);
    run = gap === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const yesterdayActive = days.has(key(1));
  return {
    currentStreak: current,
    playedToday,
    streakAtRisk: !playedToday && current > 0 && (yesterdayActive || freezeUsed),
    longestStreak: Math.max(longest, current),
    freezeUsed,
    freezeAvailable: lastBridge === null || lastBridge >= 7,
  };
}
