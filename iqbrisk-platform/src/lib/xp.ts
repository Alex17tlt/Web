import { and, eq, gte, notExists, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, gameResults, xpEvents } from "@/db/schema";
import { evaluateTier } from "@/lib/games";

export const ACTIVITY_XP = 15;

export type XpSource = "game" | "activity" | "badge";

/** Records one XP award. The same (user, source, ref) is only ever counted once. */
export function addXp(userId: string, source: XpSource, ref: string, amount: number, at?: Date) {
  if (amount <= 0) return;
  db.insert(xpEvents)
    .values({ id: crypto.randomUUID(), userId, source, ref, amount: Math.round(amount), ...(at ? { createdAt: at } : {}) })
    .onConflictDoNothing()
    .run();
}

const synced = new Set<string>();

/**
 * Brings the ledger up to date with games and tests/lessons that were saved before it existed.
 * Idempotent (unique user/source/ref), and only runs once per member per server process.
 */
export function syncXp(userId: string) {
  if (synced.has(userId)) return;

  const missingGames = db
    .select()
    .from(gameResults)
    .where(
      and(
        eq(gameResults.userId, userId),
        notExists(
          db
            .select({ one: sql`1` })
            .from(xpEvents)
            .where(and(eq(xpEvents.userId, userId), eq(xpEvents.source, "game"), eq(xpEvents.ref, gameResults.id))),
        ),
      ),
    )
    .all();
  for (const r of missingGames) {
    const amount = r.detail?.xpEarned ?? 20 + evaluateTier(r.game, r.level, r.score).xpBonus;
    addXp(userId, "game", r.id, amount, r.createdAt);
  }

  const missingActivity = db
    .select({ id: activityLog.id, at: activityLog.createdAt })
    .from(activityLog)
    .where(
      and(
        eq(activityLog.userId, userId),
        notExists(
          db
            .select({ one: sql`1` })
            .from(xpEvents)
            .where(and(eq(xpEvents.userId, userId), eq(xpEvents.source, "activity"), eq(xpEvents.ref, activityLog.id))),
        ),
      ),
    )
    .all();
  for (const r of missingActivity) addXp(userId, "activity", r.id, ACTIVITY_XP, r.at);

  synced.add(userId);
}

export function getTotalXp(userId: string): number {
  syncXp(userId);
  const row = db
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
    .from(xpEvents)
    .where(eq(xpEvents.userId, userId))
    .get();
  return row?.total ?? 0;
}

export function getXpSince(userId: string, since: Date): number {
  syncXp(userId);
  const row = db
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
    .from(xpEvents)
    .where(and(eq(xpEvents.userId, userId), gte(xpEvents.createdAt, since)))
    .get();
  return row?.total ?? 0;
}
