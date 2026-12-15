"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import {
  bestResult,
  getDailyWorkoutProgress,
  getUserDailyStreak,
  type DailyStreakInfo,
  type DailyWorkoutProgress,
} from "@/lib/game-results";
import { awardAchievements, markBadgesSeen } from "@/lib/achievements-db";
import { userTzOffset } from "@/lib/activity";
import { addXp } from "@/lib/xp";
import { creditSkill, gameQuality } from "@/lib/skills";
import { evaluateTier, GAME_SLUGS, getGame, type TierResult } from "@/lib/games";

const Input = z.object({
  game: z.enum(GAME_SLUGS),
  level: z.number().int(),
  score: z.number().int().min(0).max(3_600_000),
  // Standard keys are documented on GameDetail in lib/games.ts; games may add their own numeric extras
  detail: z
    .object({
      durationMs: z.number().int().min(0).max(3_600_000).optional(),
      mistakes: z.number().int().min(0).max(10_000).optional(),
      total: z.number().int().min(0).max(10_000).optional(),
      avgReactionMs: z.number().int().min(0).max(60_000).optional(),
    })
    .catchall(z.number())
    .optional(),
});

export interface SaveGameResponse {
  skill: { domain: string; applied: number; before: number; after: number };
  best: number;
  isBest: boolean;
  tier: TierResult;
  xpEarned: number;
  streak: DailyStreakInfo;
  dailyWorkout: DailyWorkoutProgress;
  /** Badge ids unlocked by this result (already marked as seen: the celebration shows them). */
  newBadges: string[];
}

export async function saveGameResult(raw: unknown): Promise<SaveGameResponse | { error: true }> {
  const { user } = await requireMember();
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { error: true };

  const { game: slug, level, score, detail } = parsed.data;
  const game = getGame(slug)!;
  if (!(game.levels as readonly number[]).includes(level)) return { error: true };
  if (game.unit === "percent" && score > 100) return { error: true };
  if (game.unit === "score" && score > 500) return { error: true };

  const previous = bestResult(user.id, slug, level);
  const isBest = !previous || (game.better === "lower" ? score < previous.score : score > previous.score);
  const tier = evaluateTier(slug, level, score);
  const xpEarned = 20 + tier.xpBonus + (isBest ? 15 : 0);

  const resultId = crypto.randomUUID();
  db.insert(gameResults)
    .values({
      id: resultId,
      userId: user.id,
      game: slug,
      level,
      score,
      detail: { ...detail, xpEarned, tier: tier.percentile },
      tzOffsetMin: userTzOffset(user.id),
    })
    .run();
  addXp(user.id, "game", resultId, xpEarned);

  const skill = creditSkill(user.id, game.domain, `game:${slug}`, gameQuality(tier.tier), "game");
  const streak = getUserDailyStreak(user.id);
  const dailyWorkout = getDailyWorkoutProgress(user.id);
  const newBadges = awardAchievements(user.id).map((b) => b.id);
  markBadgesSeen(user.id, newBadges);

  revalidatePath("/games", "layout"); // refreshes bests + recent results
  return {
    skill,
    best: isBest || !previous ? score : previous.score,
    isBest,
    tier,
    xpEarned,
    streak,
    dailyWorkout,
    newBadges,
  };
}
