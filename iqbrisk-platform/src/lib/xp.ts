import { and, eq, gte, inArray, notExists, sql } from "drizzle-orm";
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
const INSERT_CHUNK = 200;

function missingGameAmount(r: typeof gameResults.$inferSelect): number {
  return r.detail?.xpEarned ?? 20 + evaluateTier(r.game, r.level, r.score).xpBonus;
}

function insertXp(
  rows: (typeof xpEvents.$inferInsert)[],
) {
  for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
    db.insert(xpEvents).values(rows.slice(i, i + INSERT_CHUNK)).onConflictDoNothing().run();
  }
}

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
  insertXp(
    missingGames
      .map((r) => ({ id: crypto.randomUUID(), userId, source: "game" as const, ref: r.id, amount: missingGameAmount(r), createdAt: r.createdAt }))
      .filter((row) => row.amount > 0),
  );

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
  insertXp(
    missingActivity.map((r) => ({
      id: crypto.randomUUID(),
      userId,
      source: "activity" as const,
      ref: r.id,
      amount: ACTIVITY_XP,
      createdAt: r.at,
    })),
  );

  synced.add(userId);
}

/**
 * Batch version of syncXp for analytics. Only the pending user IDs are queried,
 * in chunks, so a new member does not cause a scan of the whole backlog.
 */
export function syncXpAll(userIds: Iterable<string>) {
  const pending = [...userIds].filter((userId) => !synced.has(userId));
  if (!pending.length) return;

  for (let i = 0; i < pending.length; i += INSERT_CHUNK) {
    const ids = pending.slice(i, i + INSERT_CHUNK);

    const missingGames = db
      .select()
      .from(gameResults)
      .where(
        and(
          inArray(gameResults.userId, ids),
          notExists(
            db
              .select({ one: sql`1` })
              .from(xpEvents)
              .where(and(eq(xpEvents.userId, gameResults.userId), eq(xpEvents.source, "game"), eq(xpEvents.ref, gameResults.id))),
          ),
        ),
      )
      .all();
    insertXp(
      missingGames
        .map((r) => ({
          id: crypto.randomUUID(),
          userId: r.userId,
          source: "game" as const,
          ref: r.id,
          amount: missingGameAmount(r),
          createdAt: r.createdAt,
        }))
        .filter((row) => row.amount > 0),
    );

    const missingActivity = db
      .select({ id: activityLog.id, userId: activityLog.userId, at: activityLog.createdAt })
      .from(activityLog)
      .where(
        and(
          inArray(activityLog.userId, ids),
          notExists(
            db
              .select({ one: sql`1` })
              .from(xpEvents)
              .where(and(eq(xpEvents.userId, activityLog.userId), eq(xpEvents.source, "activity"), eq(xpEvents.ref, activityLog.id))),
          ),
        ),
      )
      .all();
    insertXp(
      missingActivity.map((r) => ({
        id: crypto.randomUUID(),
        userId: r.userId,
        source: "activity" as const,
        ref: r.id,
        amount: ACTIVITY_XP,
        createdAt: r.at,
      })),
    );

    for (const userId of ids) synced.add(userId);
  }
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
