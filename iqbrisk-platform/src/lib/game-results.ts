import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { getGame } from "@/lib/games";

export function bestResult(userId: string, slug: string, level: number) {
  const lowerIsBetter = getGame(slug)?.better === "lower";
  return db
    .select()
    .from(gameResults)
    .where(and(eq(gameResults.userId, userId), eq(gameResults.game, slug), eq(gameResults.level, level)))
    .orderBy(lowerIsBetter ? asc(gameResults.score) : desc(gameResults.score))
    .limit(1)
    .get();
}

export function recentResults(userId: string, slug: string, limit = 8) {
  return db
    .select()
    .from(gameResults)
    .where(and(eq(gameResults.userId, userId), eq(gameResults.game, slug)))
    .orderBy(desc(gameResults.createdAt))
    .limit(limit)
    .all();
}
