import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { activitySince, DAY_MS, dateKey } from "@/lib/activity";
import { getGame } from "@/lib/games";
import { getSkillScores } from "@/lib/skills";
import { getLatestAttempt } from "@/lib/queries";
import { DOMAINS, type Domain } from "@/lib/types";

/** Tests that report an IQ score (the others score 0-100 and are not comparable with the signup IQ). */
export const IQ_TESTS = ["quick-iq"] as const;
export const RETEST_AFTER_DAYS = 28;

export interface DomainGrowth {
  domain: Domain;
  sessions: number;
  /** Points gained since signup, one decimal (same as the blueprint). Only domains that improved are listed. */
  gained: number;
}

export interface Progress {
  activeDays: number;
  sessions: number;
  xp: number;
  growth: DomainGrowth[];
  /** Latest IQ-type test result, only when it is above the signup score. */
  iq: { baseline: number; latest: number } | null;
  retestDue: boolean;
  hasActivity: boolean;
}

/**
 * Positive-only: it compares a member with their own starting scores and leaves out anything
 * that stayed flat. Skill scores never go down.
 */
export function getProgress(userId: string, days = 30): Progress {
  const since = new Date(Date.now() - days * DAY_MS);
  const games = db.select().from(gameResults).where(eq(gameResults.userId, userId)).orderBy(gameResults.createdAt).all();
  const activity = activitySince(userId);
  const recentGames = games.filter((g) => g.createdAt >= since);
  const recentActivity = activity.filter((a) => a.createdAt >= since);

  const activeDays = new Set([...recentGames, ...recentActivity].map((r) => dateKey(r.createdAt))).size;
  const xp =
    recentGames.reduce((sum, g) => sum + (g.detail?.xpEarned ?? 20), 0) + recentActivity.length * 15;

  // Same numbers as the blueprint circles: only domains that grew since signup
  const skills = getSkillScores(userId);
  const growth: DomainGrowth[] = [];
  for (const domain of DOMAINS) {
    const gained = Math.round((skills[domain].current - skills[domain].baseline + skills[domain].fraction) * 10) / 10;
    if (gained >= 0.1) {
      growth.push({ domain, sessions: games.filter((g) => getGame(g.game)?.domain === domain).length, gained });
    }
  }
  growth.sort((a, b) => b.gained - a.gained);

  const attempt = getLatestAttempt(userId);
  const iqRows = activity.filter((a) => a.kind === "test" && a.score !== null && (IQ_TESTS as readonly string[]).includes(a.ref));
  const latest = iqRows[0]?.score ?? null;
  const baseline = attempt?.iqScore ?? null;
  const iq = baseline !== null && latest !== null && latest > baseline ? { baseline, latest } : null;

  const lastIqAt = iqRows[0]?.createdAt ?? attempt?.createdAt ?? null;
  const retestDue = !!lastIqAt && Date.now() - lastIqAt.getTime() >= RETEST_AFTER_DAYS * DAY_MS;

  return {
    activeDays,
    sessions: recentGames.length + recentActivity.length,
    xp,
    growth,
    iq,
    retestDue,
    hasActivity: games.length + activity.length > 0,
  };
}

export const hasRecentActivity = (userId: string, days: number) =>
  db
    .select({ id: gameResults.id })
    .from(gameResults)
    .where(and(eq(gameResults.userId, userId), gte(gameResults.createdAt, new Date(Date.now() - days * DAY_MS))))
    .limit(1)
    .get() !== undefined || activitySince(userId, new Date(Date.now() - days * DAY_MS)).length > 0;
