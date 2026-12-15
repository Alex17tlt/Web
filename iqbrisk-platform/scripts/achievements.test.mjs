// Run from iqbrisk-platform:
//   node --import tsx --import ./scripts/register-alias.mjs --test scripts/achievements.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "iqb-ach-"));
process.env.DATABASE_PATH = path.join(dir, "app.db");
execFileSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "push", "--force"], {
  env: process.env,
  stdio: "ignore",
});

const { db } = await import("../src/db/index.ts");
const { users, gameResults, quizAttempts, xpEvents, userAchievements } = await import("../src/db/schema.ts");
const { BADGES, nextUp, unlockedIds } = await import("../src/lib/achievements.ts");
const { awardAchievements, getUnseenBadges, markBadgesSeen } = await import("../src/lib/achievements-db.ts");
const { getTotalXp } = await import("../src/lib/xp.ts");
const { isValidTimezone, tzOffsetMinutes } = await import("../src/lib/timezone.ts");

const zero = {
  longestStreak: 0, gamesPlayed: 0, gamesTried: 0, goldPlus: 0, diamonds: 0, diamondGames: 0, personalBests: 0,
  maxGamesInDay: 0, activeDays30: 0, bestDomainGain: 0, domainsImproved: 0, domainsMastered: 0,
  lessonsDone: 0, coursesFinished: 0, testsTried: 0, level: 1,
};

test("badge ids are unique and thresholds are met exactly at the target", () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  assert.deepEqual(unlockedIds(zero), []);
  assert.deepEqual(unlockedIds({ ...zero, longestStreak: 7 }), ["streak_3", "streak_7"]);
  assert.ok(unlockedIds({ ...zero, level: 3 }).includes("level_3"));
  assert.ok(!unlockedIds({ ...zero, level: 2 }).includes("level_3"));
});

test("next up is the closest unearned badge", () => {
  const next = nextUp({ ...zero, longestStreak: 2 }, new Set());
  assert.equal(next.badge.id, "streak_3"); // 2/3 beats everything else
  const after = nextUp({ ...zero, longestStreak: 2 }, new Set(["streak_3"]));
  assert.notEqual(after.badge.id, "streak_3");
});

test("timezone helpers", () => {
  assert.equal(isValidTimezone("Europe/Berlin"), true);
  assert.equal(isValidTimezone("Not/AZone"), false);
  assert.equal(tzOffsetMinutes("Europe/Berlin", new Date("2026-01-15T12:00:00Z")), 60);
  assert.equal(tzOffsetMinutes("Europe/Berlin", new Date("2026-07-15T12:00:00Z")), 120);
  assert.equal(tzOffsetMinutes("Asia/Kolkata", new Date("2026-07-15T12:00:00Z")), 330);
  assert.equal(tzOffsetMinutes("America/New_York", new Date("2026-01-15T12:00:00Z")), -300);
  assert.equal(tzOffsetMinutes(null), null);
});

test("awarding is idempotent and the XP ledger backfills history without double counting", () => {
  db.insert(users).values({ id: "u1", email: "a@b.c", username: "tester" }).run();
  db.insert(quizAttempts)
    .values({
      id: "q1", userId: "u1", quizVersion: "t", answers: [], iqScore: 100, percentile: 50,
      domainScores: { reasoning: 50, memory: 50, attention: 50, speed: 50, flexibility: 50 },
    })
    .run();
  // A 5x5 Schulte in 20 s is diamond. Saved before the ledger existed: no xp_events rows, no xpEarned in detail.
  db.insert(gameResults).values({ id: "g1", userId: "u1", game: "schulte", level: 5, score: 20000 }).run();

  const first = awardAchievements("u1").map((b) => b.id).sort();
  assert.deepEqual(first, ["games_first", "tier_diamond_first", "tier_gold_first"]);

  const xp = getTotalXp("u1");
  assert.equal(xp, 20 + 25 + 20 + 30 + 50); // game (base + diamond bonus) + three badges

  assert.deepEqual(awardAchievements("u1"), []); // nothing new the second time
  assert.equal(getTotalXp("u1"), xp); // and no extra XP
  assert.equal(db.select().from(userAchievements).all().length, 3);
  assert.equal(db.select().from(xpEvents).all().length, 4);

  assert.equal(getUnseenBadges("u1").length, 3);
  markBadgesSeen("u1", ["games_first"]);
  assert.equal(getUnseenBadges("u1").length, 2);
  markBadgesSeen("u1");
  assert.equal(getUnseenBadges("u1").length, 0);
});
