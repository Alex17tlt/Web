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
import { creditSkill, gameQuality } from "@/lib/skills";
import { evaluateTier, GAME_SLUGS, getGame, type TierResult } from "@/lib/games";

const Input = z.object({
  game: z.enum(GAME_SLUGS),
  level: z.number().int(),
  score: z.number().int().min(0).max(3_600_000),
  detail: z.record(z.string(), z.number()).optional(),
});

export interface SaveGameResponse {
  skill: { domain: string; applied: number; before: number; after: number };
  best: number;
  isBest: boolean;
  tier: TierResult;
  xpEarned: number;
  streak: DailyStreakInfo;
  dailyWorkout: DailyWorkoutProgress;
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

  db.insert(gameResults)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      game: slug,
      level,
      score,
      detail: { ...detail, xpEarned, tier: tier.percentile },
    })
    .run();

  const skill = creditSkill(user.id, game.domain, `game:${slug}`, gameQuality(tier.tier), "game");
  const streak = getUserDailyStreak(user.id);
  const dailyWorkout = getDailyWorkoutProgress(user.id);

  revalidatePath("/games", "layout"); // refreshes bests + recent results
  return {
    skill,
    best: isBest || !previous ? score : previous.score,
    isBest,
    tier,
    xpEarned,
    streak,
    dailyWorkout,
  };
}
