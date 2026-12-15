import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { gameResults } from "@/db/schema";
import { activitySince, DAY_MS, dateKey } from "@/lib/activity";
import { COURSES } from "@/lib/courses";
import { GAMES } from "@/lib/games";
import { getLatestAttempt } from "@/lib/queries";
import { TESTS } from "@/lib/tests";
import { DOMAINS } from "@/lib/types";

export type SessionTask =
  | { kind: "game"; slug: string; msg: string; done: boolean; href: string }
  | { kind: "lesson"; slug: string; msg: string; done: boolean; href: string; lesson: number }
  | { kind: "test"; slug: string; msg: string; done: boolean; href: string; minutes: number };

export interface DailySession {
  tasks: SessionTask[];
  doneCount: number;
  complete: boolean;
}

const startOfTodayUtc = () => new Date(`${dateKey(new Date())}T00:00:00.000Z`);

/** Three short tasks for today: a game for the weakest skill, the next lesson, and a test. */
export function getDailySession(userId: string): DailySession {
  const today = startOfTodayUtc();
  const todayGames = db
    .select({ game: gameResults.game })
    .from(gameResults)
    .where(and(eq(gameResults.userId, userId), gte(gameResults.createdAt, today)))
    .orderBy(desc(gameResults.createdAt))
    .all();

  // Last time each game was played, so we rotate instead of repeating yesterday's game
  const lastPlayed = new Map<string, number>();
  for (const r of db
    .select({ game: gameResults.game, at: gameResults.createdAt })
    .from(gameResults)
    .where(eq(gameResults.userId, userId))
    .orderBy(desc(gameResults.createdAt))
    .all()) {
    if (!lastPlayed.has(r.game)) lastPlayed.set(r.game, r.at.getTime());
  }
  const recentCutoff = today.getTime() - DAY_MS; // yesterday 00:00 UTC onward counts as recent

  // 1. Game for the weakest skill that has a game
  const attempt = getLatestAttempt(userId);
  const domains = [...DOMAINS].sort((a, b) => (attempt?.domainScores[a] ?? 50) - (attempt?.domainScores[b] ?? 50));
  const candidates = domains.flatMap((d) => GAMES.filter((g) => g.domain === d));
  const gameDone = todayGames.length > 0;
  const game = gameDone
    ? (GAMES.find((g) => g.slug === todayGames[0].game) ?? candidates[0])
    : (candidates.find((g) => (lastPlayed.get(g.slug) ?? 0) < recentCutoff) ?? // weakest skill, not played since before yesterday
      [...candidates].sort((a, b) => (lastPlayed.get(a.slug) ?? 0) - (lastPlayed.get(b.slug) ?? 0))[0] ?? // all recent: the one left alone longest
      GAMES[0]);

  // 2. Next lesson of the course touched most recently
  const all = activitySince(userId);
  const lessons = all.filter((a) => a.kind === "lesson");
  const lessonDone = lessons.some((a) => a.createdAt >= today);
  let course: (typeof COURSES)[number] = COURSES[0];
  let nextLesson = 1;
  if (lessons.length) {
    const [slug, index] = lessons[0].ref.split(":");
    const last = COURSES.findIndex((c) => c.slug === slug);
    if (last >= 0) {
      const done = Number(index) + 1; // lesson indexes are 0-based
      if (done < COURSES[last].lessons) {
        course = COURSES[last];
        nextLesson = done + 1;
      } else {
        course = COURSES[(last + 1) % COURSES.length];
      }
    }
  }

  // 3. Shortest test never taken, otherwise the one taken longest ago
  const lastTaken = new Map<string, number>();
  for (const a of all) if (a.kind === "test" && !lastTaken.has(a.ref)) lastTaken.set(a.ref, a.createdAt.getTime());
  const testDone = all.some((a) => a.kind === "test" && a.createdAt >= today);
  const untaken = TESTS.filter((t) => !lastTaken.has(t.slug)).sort((a, b) => a.minutes - b.minutes);
  const test = untaken[0] ?? [...TESTS].sort((a, b) => (lastTaken.get(a.slug) ?? 0) - (lastTaken.get(b.slug) ?? 0))[0];

  const tasks: SessionTask[] = [
    { kind: "game", slug: game.slug, msg: game.msg, done: gameDone, href: `/games/${game.slug}` },
    { kind: "lesson", slug: course.slug, msg: course.msg, done: lessonDone, href: `/courses/${course.slug}/index.html`, lesson: nextLesson },
    { kind: "test", slug: test.slug, msg: test.msg, done: testDone, href: `/tests/${test.slug}/index.html`, minutes: test.minutes },
  ];
  const doneCount = tasks.filter((t) => t.done).length;
  return { tasks, doneCount, complete: doneCount === tasks.length };
}

export const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);
