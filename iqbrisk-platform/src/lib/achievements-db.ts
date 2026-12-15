import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, gameResults, userAchievements } from "@/db/schema";
import { activeDateKeys, DAY_MS, dateKey } from "@/lib/activity";
import { BADGES, getBadge, isUnlocked, SKILL_MASTERY_GAIN, type BadgeDef, type Metrics } from "@/lib/achievements";
import { COURSES } from "@/lib/courses";
import { getUserBrainStats, getUserDailyStreak } from "@/lib/game-results";
import { evaluateTier, GAMES, getGame } from "@/lib/games";
import { getSkillScores } from "@/lib/skills";
import { TESTS } from "@/lib/tests";
import { DOMAINS } from "@/lib/types";
import { addXp } from "@/lib/xp";

/** Everything a badge can look at, computed from the member's full history. */
export function buildMetrics(userId: string): Metrics {
  const games = db.select().from(gameResults).where(eq(gameResults.userId, userId)).orderBy(asc(gameResults.createdAt)).all();

  const tried = new Set<string>();
  const diamondGames = new Set<string>();
  const perDay = new Map<string, number>();
  const bestSoFar = new Map<string, number>(); // "game:level" -> best score so far, replaying history in order
  let goldPlus = 0;
  let diamonds = 0;
  let personalBests = 0;
  for (const g of games) {
    tried.add(g.game);
    const tier = evaluateTier(g.game, g.level, g.score).tier;
    if (tier === "gold" || tier === "diamond") goldPlus++;
    if (tier === "diamond") {
      diamonds++;
      diamondGames.add(g.game);
    }
    const day = dateKey(g.createdAt);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);

    const key = `${g.game}:${g.level}`;
    const prev = bestSoFar.get(key);
    const lowerIsBetter = getGame(g.game)?.better === "lower";
    // The very first result for a game/level is not counted: a "personal best" needs something to beat
    if (prev !== undefined && (lowerIsBetter ? g.score < prev : g.score > prev)) personalBests++;
    if (prev === undefined || (lowerIsBetter ? g.score < prev : g.score > prev)) bestSoFar.set(key, g.score);
  }

  const activity = db.select().from(activityLog).where(eq(activityLog.userId, userId)).all();
  const lessonRefs = new Set(activity.filter((a) => a.kind === "lesson").map((a) => a.ref));
  const coursesFinished = COURSES.filter((c) => {
    let done = 0;
    for (let i = 0; i < c.lessons; i++) if (lessonRefs.has(`${c.slug}:${i}`)) done++;
    return done === c.lessons;
  }).length;
  const validTests = new Set<string>(TESTS.map((t) => t.slug));
  const testsTried = new Set(activity.filter((a) => a.kind === "test" && validTests.has(a.ref)).map((a) => a.ref)).size;

  const cutoff = dateKey(new Date(Date.now() - 29 * DAY_MS));
  const activeDays30 = [...activeDateKeys(userId)].filter((k) => k >= cutoff).length;

  const skills = getSkillScores(userId);
  const gains = DOMAINS.map((d) => skills[d].current - skills[d].baseline);

  return {
    longestStreak: getUserDailyStreak(userId).longestStreak,
    gamesPlayed: games.length,
    gamesTried: [...tried].filter((slug) => GAMES.some((g) => g.slug === slug)).length,
    goldPlus,
    diamonds,
    diamondGames: diamondGames.size,
    personalBests,
    maxGamesInDay: Math.max(0, ...perDay.values()),
    activeDays30,
    bestDomainGain: Math.max(0, ...gains),
    domainsImproved: gains.filter((g) => g >= 1).length,
    domainsMastered: DOMAINS.filter((d, i) => gains[i] >= SKILL_MASTERY_GAIN || skills[d].current >= 99).length,
    lessonsDone: lessonRefs.size,
    coursesFinished,
    testsTried,
    level: getUserBrainStats(userId).level,
  };
}

export interface EarnedBadge {
  badgeId: string;
  unlockedAt: Date;
  seenAt: Date | null;
}

export function getEarned(userId: string): EarnedBadge[] {
  return db
    .select({ badgeId: userAchievements.badgeId, unlockedAt: userAchievements.unlockedAt, seenAt: userAchievements.seenAt })
    .from(userAchievements)
    .where(eq(userAchievements.userId, userId))
    .all()
    .filter((r) => getBadge(r.badgeId)); // ignore badges that were removed from the catalogue
}

/**
 * Unlocks every badge the member now qualifies for, grants its XP once, and returns what is new.
 * Safe to call as often as you like: unlocking is idempotent. Badge XP can lift the level, which can
 * unlock a level badge, so it repeats until nothing changes.
 */
export function awardAchievements(userId: string): BadgeDef[] {
  const unlockedNow: BadgeDef[] = [];
  for (let pass = 0; pass < 3; pass++) {
    const have = new Set(getEarned(userId).map((e) => e.badgeId));
    const metrics = buildMetrics(userId);
    const fresh = BADGES.filter((badge) => !have.has(badge.id) && isUnlocked(badge, metrics));
    if (fresh.length === 0) break;
    for (const badge of fresh) {
      const res = db
        .insert(userAchievements)
        .values({ id: crypto.randomUUID(), userId, badgeId: badge.id })
        .onConflictDoNothing()
        .run();
      if (res.changes === 0) continue; // another request got there first
      addXp(userId, "badge", badge.id, badge.xp);
      unlockedNow.push(badge);
    }
  }
  return unlockedNow;
}

/** Badges unlocked but not yet celebrated, oldest first. */
export function getUnseenBadges(userId: string): BadgeDef[] {
  return db
    .select({ badgeId: userAchievements.badgeId })
    .from(userAchievements)
    .where(and(eq(userAchievements.userId, userId), isNull(userAchievements.seenAt)))
    .orderBy(asc(userAchievements.unlockedAt))
    .all()
    .flatMap((r) => getBadge(r.badgeId) ?? []);
}

/** Marks badges as celebrated: only the given ids, or every unseen one when omitted. */
export function markBadgesSeen(userId: string, badgeIds?: string[]) {
  if (badgeIds && badgeIds.length === 0) return;
  db.update(userAchievements)
    .set({ seenAt: new Date() })
    .where(
      and(
        eq(userAchievements.userId, userId),
        isNull(userAchievements.seenAt),
        badgeIds ? inArray(userAchievements.badgeId, badgeIds) : undefined,
      ),
    )
    .run();
}
