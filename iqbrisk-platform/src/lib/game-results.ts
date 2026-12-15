import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { activeDateKeys, computeStreak, dateKey, type StreakResult } from "@/lib/activity";
import { evaluateTier, GAMES, getGame } from "@/lib/games";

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

export type DailyStreakInfo = StreakResult;

/** Streak across games, tests and lessons, with one free freeze. */
export function getUserDailyStreak(userId: string): DailyStreakInfo {
  return computeStreak(activeDateKeys(userId));
}

function toDateKey(date: Date): string {
  return dateKey(date);
}

export interface DailyWorkoutProgress {
  target: number;
  completed: number;
  isComplete: boolean;
  playedSlugsToday: string[];
  recommendedSlug: string;
}

export function getDailyWorkoutProgress(userId: string): DailyWorkoutProgress {
  const TARGET = 3;
  const todayKey = toDateKey(new Date());

  const records = db
    .select({ game: gameResults.game, createdAt: gameResults.createdAt })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .orderBy(desc(gameResults.createdAt))
    .all();

  const todayGames = records.filter((r) => toDateKey(r.createdAt) === todayKey);
  const playedSlugsToday = Array.from(new Set(todayGames.map((g) => g.game)));

  // Suggest a game not played today to promote balanced cognitive training
  const unplayed = GAMES.filter((g) => !playedSlugsToday.includes(g.slug));
  const recommendedSlug = unplayed.length > 0 ? unplayed[0].slug : GAMES[0].slug;

  return {
    target: TARGET,
    completed: Math.min(todayGames.length, TARGET),
    isComplete: todayGames.length >= TARGET,
    playedSlugsToday,
    recommendedSlug,
  };
}

export interface BrainStats {
  totalXp: number;
  level: number;
  levelTitle: string;
  xpInLevel: number;
  xpForNextLevel: number;
  progressPercent: number;
}

const LEVEL_THRESHOLDS = [
  { level: 1, title: "Novice", minXp: 0, maxXp: 150 },
  { level: 2, title: "Explorer", minXp: 150, maxXp: 350 },
  { level: 3, title: "Strategist", minXp: 350, maxXp: 650 },
  { level: 4, title: "Focus Master", minXp: 650, maxXp: 1050 },
  { level: 5, title: "Agility Expert", minXp: 1050, maxXp: 1550 },
  { level: 6, title: "Mastermind", minXp: 1550, maxXp: 2200 },
];

export function getUserBrainStats(userId: string): BrainStats {
  const records = db
    .select({ game: gameResults.game, level: gameResults.level, score: gameResults.score, detail: gameResults.detail })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .all();

  let totalXp = 0;
  for (const r of records) {
    totalXp += 20; // base XP for completing a workout game
    const tier = evaluateTier(r.game, r.level, r.score);
    totalXp += tier.xpBonus;
  }

  // Determine user level
  let current = LEVEL_THRESHOLDS[0];
  for (const threshold of LEVEL_THRESHOLDS) {
    if (totalXp >= threshold.minXp) {
      current = threshold;
    }
  }

  const isMaxLevel = current.level === LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1].level && totalXp >= current.maxXp;
  const range = current.maxXp - current.minXp;
  const xpInLevel = Math.max(0, totalXp - current.minXp);
  const progressPercent = isMaxLevel ? 100 : Math.min(100, Math.round((xpInLevel / range) * 100));

  return {
    totalXp,
    level: current.level,
    levelTitle: current.title,
    xpInLevel,
    xpForNextLevel: current.maxXp,
    progressPercent,
  };
}
