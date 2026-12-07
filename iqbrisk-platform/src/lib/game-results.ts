import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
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

export interface DailyStreakInfo {
  currentStreak: number;
  playedToday: boolean;
  streakAtRisk: boolean;
  longestStreak: number;
}

function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUserDailyStreak(userId: string): DailyStreakInfo {
  const records = db
    .select({ createdAt: gameResults.createdAt })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .orderBy(desc(gameResults.createdAt))
    .all();

  if (records.length === 0) {
    return { currentStreak: 0, playedToday: false, streakAtRisk: false, longestStreak: 0 };
  }

  const dateSet = new Set<string>();
  for (const r of records) {
    dateSet.add(toDateKey(r.createdAt));
  }

  const sortedDates = Array.from(dateSet).sort().reverse(); // newest first
  const todayKey = toDateKey(new Date());
  const yesterdayKey = toDateKey(new Date(Date.now() - 86_400_000));

  const playedToday = dateSet.has(todayKey);
  const playedYesterday = dateSet.has(yesterdayKey);
  const streakAtRisk = !playedToday && playedYesterday;

  let currentStreak = 0;
  let checkTime = playedToday ? Date.now() : Date.now() - 86_400_000;

  if (playedToday || playedYesterday) {
    while (true) {
      const key = toDateKey(new Date(checkTime));
      if (dateSet.has(key)) {
        currentStreak++;
        checkTime -= 86_400_000;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  const chronological = Array.from(dateSet).sort();
  for (let i = 0; i < chronological.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(chronological[i - 1]).getTime();
      const curr = new Date(chronological[i]).getTime();
      const diffDays = Math.round((curr - prev) / 86_400_000);
      if (diffDays === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;
  }

  return {
    currentStreak,
    playedToday,
    streakAtRisk,
    longestStreak: Math.max(longestStreak, currentStreak),
  };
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
