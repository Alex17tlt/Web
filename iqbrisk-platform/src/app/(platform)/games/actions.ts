"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { bestResult } from "@/lib/game-results";
import { GAME_SLUGS, getGame } from "@/lib/games";

const Input = z.object({
  game: z.enum(GAME_SLUGS),
  level: z.number().int(),
  score: z.number().int().min(0).max(3_600_000),
  detail: z.record(z.string(), z.number()).optional(),
});

export async function saveGameResult(raw: unknown): Promise<{ best: number; isBest: boolean } | { error: true }> {
  const { user } = await requireMember();
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { error: true };

  const { game: slug, level, score, detail } = parsed.data;
  const game = getGame(slug)!;
  if (!(game.levels as readonly number[]).includes(level)) return { error: true };
  if (game.better === "higher" && score > 100) return { error: true }; // accuracy is a percentage

  const previous = bestResult(user.id, slug, level);
  db.insert(gameResults)
    .values({ id: crypto.randomUUID(), userId: user.id, game: slug, level, score, detail: detail ?? null })
    .run();

  const isBest = !previous || (game.better === "lower" ? score < previous.score : score > previous.score);
  revalidatePath("/games", "layout"); // refreshes bests + recent results
  return { best: isBest || !previous ? score : previous.score, isBest };
}
