// Run from iqbrisk-platform:
//   node --import tsx --import ./scripts/register-alias.mjs --test scripts/members-metrics.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import Database from "better-sqlite3";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "iqb-members-"));
process.env.DATABASE_PATH = path.join(dir, "app.db");
execFileSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "push", "--force"], {
  env: process.env,
  stdio: "ignore",
});

const { db, backfillDashboardSeen } = await import("../src/db/index.ts");
const { users, subscriptions, gameResults, activityLog, xpEvents, memberActivity } = await import("../src/db/schema.ts");
const { classifyDead, classifyEngagement, summarizeTime, summarizePastDue, levelDistribution, DEAD_GRACE_DAYS, LAPSE_DAYS } = await import("../src/lib/members-metrics.ts");
const { LEVEL_THRESHOLDS, levelForXp } = await import("../src/lib/game-results.ts");
const { recordHeartbeat } = await import("../src/lib/heartbeat.ts");
const { membersReport } = await import("../src/lib/members-report.ts");
const { pruneMemberActivity } = await import("../src/lib/jobs.ts");
const { withHeartbeat } = await import("../src/lib/heartbeat-inject.ts");
const { recordPaymentFailure, clearPaymentFailure } = await import("../src/lib/payment-failures.ts");

const DAY = 86_400_000;
const now = new Date();
const ago = (days) => new Date(now.getTime() - days * DAY);

test("levelForXp matches the level boundaries", () => {
  assert.equal(levelForXp(0).level, 1);
  assert.equal(levelForXp(149).level, 1);
  assert.equal(levelForXp(150).level, 2);
  assert.equal(levelForXp(349).level, 2);
  assert.equal(levelForXp(350).level, 3);
  assert.equal(levelForXp(1550).level, 6);
  assert.equal(levelForXp(99999).level, 6);
});

test("classifyDead: grace period, never started, lapsed, alive", () => {
  const base = { now };
  assert.equal(classifyDead({ ...base, dashboardSeenAt: null, lastActivityAt: null }), null);
  assert.equal(classifyDead({ ...base, dashboardSeenAt: ago(1), lastActivityAt: null }), "new");
  assert.equal(classifyDead({ ...base, dashboardSeenAt: ago(DEAD_GRACE_DAYS + 1), lastActivityAt: null }), "never_started");
  assert.equal(classifyDead({ ...base, dashboardSeenAt: ago(60), lastActivityAt: ago(LAPSE_DAYS + 1) }), "lapsed");
  assert.equal(classifyDead({ ...base, dashboardSeenAt: ago(60), lastActivityAt: ago(LAPSE_DAYS - 1) }), "alive");
});

test("classifyEngagement and summarizeTime", () => {
  assert.deepEqual(classifyEngagement({ games: 2, tests: 0, lessons: 0 }), { games: true, tests: false, lessons: false, none: false });
  assert.equal(classifyEngagement({ games: 0, tests: 0, lessons: 0 }).none, true);
  assert.deepEqual(summarizeTime([]), { trackedMembers: 0, avgMinutesPerActiveDay: null, avgMinutesPerMember: null, medianMinutesPerMember: null });
  const t = summarizeTime([{ seconds: 600, days: 2 }, { seconds: 1800, days: 3 }, { seconds: 0, days: 0 }]);
  assert.equal(t.trackedMembers, 2);
  assert.equal(t.avgMinutesPerActiveDay, 2400 / 60 / 5);
  assert.equal(t.avgMinutesPerMember, 20);
  assert.equal(t.medianMinutesPerMember, 20);
});

test("summarizePastDue buckets by decline reason and separates stale local status", () => {
  const due = (code, noRetryLeft = false) => ({ stripeStatus: "past_due", code, noRetryLeft });
  const s = summarizePastDue([
    due("insufficient_funds"),
    due("insufficient_funds", true),
    due("authentication_required"),
    due(null),
    { stripeStatus: "active", code: null, noRetryLeft: false }, // Stripe says paid: our row is stale
    { stripeStatus: "canceled", code: null, noRetryLeft: true },
    { stripeStatus: null, code: null, noRetryLeft: false }, // Stripe unreachable for this one
  ]);
  assert.equal(s.total, 7);
  assert.deepEqual(s.groups, [
    { key: "insufficient_funds", count: 2 },
    { key: "recovered", count: 2 },
    { key: "authentication_required", count: 1 },
    { key: "lookup_failed", count: 1 },
    { key: "unknown", count: 1 },
  ]);
  assert.equal(s.noRetryLeft, 1); // stale and unreachable rows never count as "no retry left"
  assert.deepEqual(summarizePastDue([]), { total: 0, groups: [], noRetryLeft: 0 });
});

test("payment failure reason is stored per attempt and cleared on recovery", () => {
  db.insert(users).values({ id: "pf", email: "pf@x.y", username: "pf" }).run();
  db.insert(subscriptions).values({ id: "s-pf", userId: "pf", provider: "stripe", status: "past_due", currentPeriodEnd: new Date("2020-01-01") }).run(); // expired, so it is not an "active member" in the report test below
  const read = () => db.select().from(subscriptions).all().find((s) => s.id === "s-pf");

  recordPaymentFailure("s-pf", { code: "insufficient_funds", message: "Your card has insufficient funds.", attempts: 1 }, new Date("2026-12-01T10:00:00Z"));
  assert.equal(read().paymentFailCode, "insufficient_funds");
  assert.equal(read().paymentFailAttempts, 1);

  // A later attempt overwrites the earlier reason
  recordPaymentFailure("s-pf", { code: "do_not_honor", message: "x".repeat(500), attempts: 2 }, new Date("2026-12-04T10:00:00Z"));
  assert.equal(read().paymentFailCode, "do_not_honor");
  assert.equal(read().paymentFailAttempts, 2);
  assert.equal(read().paymentFailMessage.length, 300); // long messages are clipped
  assert.equal(read().paymentFailedAt.toISOString(), "2026-12-04T10:00:00.000Z");

  clearPaymentFailure("s-pf");
  const cleared = read();
  assert.deepEqual([cleared.paymentFailedAt, cleared.paymentFailCode, cleared.paymentFailMessage, cleared.paymentFailAttempts], [null, null, null, null]);
});

test("levelDistribution counts exact levels and cumulative reach", () => {
  const rows = levelDistribution([0, 100, 400, 400, 2000], levelForXp, LEVEL_THRESHOLDS);
  assert.deepEqual(rows.map((r) => r.count), [2, 0, 2, 0, 0, 1]);
  assert.equal(rows[0].reached, 5);
  assert.equal(rows[2].reached, 3);
  assert.equal(rows[5].reached, 1);
});

test("heartbeat credits only continuous presence", () => {
  db.insert(users).values({ id: "hb", email: "hb@x.y", username: "hb" }).run();
  const t0 = new Date("2026-06-10T09:00:00Z"); // 12:00 in UTC+3, far from midnight
  const at = (sec) => new Date(t0.getTime() + sec * 1000);
  assert.equal(recordHeartbeat("hb", at(0)), 0); // opens the day
  assert.equal(recordHeartbeat("hb", at(60)), 60);
  assert.equal(recordHeartbeat("hb", at(120)), 60);
  assert.equal(recordHeartbeat("hb", at(720)), 0); // 10-minute gap: a new visit, earns nothing
  assert.equal(recordHeartbeat("hb", at(720)), 0); // same instant twice: no double credit
  assert.equal(recordHeartbeat("hb", at(780)), 60);
  const row = db.select().from(memberActivity).all().find((r) => r.userId === "hb");
  assert.equal(row.seconds, 180);
  assert.equal(row.day, "2026-06-10");
});

test("heartbeat script is injected once, before </body>", () => {
  const out = withHeartbeat("<html><body>hi</body></html>");
  assert.equal(out, '<html><body>hi<script src="/heartbeat.js" defer></script></body></html>');
  assert.equal(withHeartbeat(out), out);
  assert.ok(withHeartbeat("<p>no body tag</p>").endsWith("</script>"));
});

test("pruneMemberActivity deletes only rows older than 13 months", () => {
  db.insert(users).values({ id: "pr", email: "pr@x.y", username: "pr" }).run();
  const iso = (d) => d.toISOString().slice(0, 10);
  const old = new Date(now.getTime());
  old.setUTCMonth(old.getUTCMonth() - 14);
  const fresh = new Date(now.getTime());
  fresh.setUTCMonth(fresh.getUTCMonth() - 12);
  db.insert(memberActivity).values({ id: "old", userId: "pr", day: iso(old), seconds: 5, lastBeatAt: old }).run();
  db.insert(memberActivity).values({ id: "fresh", userId: "pr", day: iso(fresh), seconds: 5, lastBeatAt: fresh }).run();
  assert.equal(pruneMemberActivity(now).pruned >= 1, true);
  const ids = db.select().from(memberActivity).all().map((r) => r.id);
  assert.ok(!ids.includes("old"));
  assert.ok(ids.includes("fresh"));
});

test("membersReport: active members, engagement, dead tiers, time and levels", () => {
  const future = new Date("2099-01-01T00:00:00Z");
  const member = (id, seenDaysAgo, status = "active", periodEnd = future) => {
    db.insert(users).values({ id, email: `${id}@x.y`, username: id, dashboardSeenAt: seenDaysAgo === null ? null : ago(seenDaysAgo) }).run();
    db.insert(subscriptions).values({ id: `s-${id}`, userId: id, provider: "fake", status, currentPeriodEnd: periodEnd }).run();
  };
  member("a", 30); // plays and tests recently
  member("b", 30); // never did anything
  member("c", 1); // just joined
  member("d", 60); // lapsed
  member("e", 60, "canceled", ago(1)); // churned: out of scope
  member("f", null); // never opened the dashboard

  db.insert(gameResults).values({ id: "ga", userId: "a", game: "schulte", level: 5, score: 30000, createdAt: ago(1) }).run();
  db.insert(activityLog).values({ id: "ta", userId: "a", kind: "test", ref: "iq", createdAt: ago(1) }).run();
  db.insert(gameResults).values({ id: "gd", userId: "d", game: "schulte", level: 5, score: 30000, createdAt: ago(40) }).run();
  db.insert(xpEvents).values({ id: "x1", userId: "a", amount: 400, source: "badge", ref: "seed" }).run(); // a: level 3

  // a spent 2 minutes; the churned member's time must not count
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 2, 9, 0, 0));
  for (const id of ["a", "e"]) for (const s of [0, 60, 120]) recordHeartbeat(id, new Date(base.getTime() + s * 1000));

  const r = membersReport(ago(7), null, now);

  assert.equal(r.activeMembers, 5);
  assert.deepEqual(r.byStatus, { active: 5 });

  // Only a did anything in the last 7 days (d's game was 40 days ago)
  assert.deepEqual(r.engagement, { games: 1, tests: 1, lessons: 0, none: 4 });

  // f never opened the dashboard, so it is outside the dead pool; e is churned
  assert.equal(r.dead.pool, 4);
  assert.equal(r.dead.neverStarted, 1); // b
  assert.equal(r.dead.lapsed, 1); // d, even though it is outside the 7-day range
  assert.equal(r.dead.newlyJoined, 1); // c
  assert.equal(r.dead.neverEntered, 1); // f

  assert.equal(r.time.trackedMembers, 1);
  assert.equal(r.time.avgMinutesPerActiveDay, 2);
  assert.ok(r.time.trackingSince);

  // a is level 3 (400 + game xp); everyone else is level 1 (d has one game)
  assert.equal(r.levels.length, LEVEL_THRESHOLDS.length);
  assert.equal(r.levels[0].reached, 5);
  assert.equal(r.levels[2].count, 1);
  assert.equal(r.levels[2].reached, 1);
  assert.equal(r.levels.reduce((s, l) => s + l.count, 0), 5);
});

test("members from before dashboard_seen_at existed are backfilled once, so the dead tiers can see them", () => {
  // Production shape: `db:push` already created the column, so every earlier member has NULL.
  const created = ago(40);
  db.insert(users).values({ id: "L1", email: "l1@x.y", username: "l1", createdAt: created }).run();
  db.insert(subscriptions).values({ id: "s-L1", userId: "L1", provider: "fake", status: "active", currentPeriodEnd: new Date("2099-01-01") }).run();
  assert.equal(db.select().from(users).all().find((u) => u.id === "L1").dashboardSeenAt, null);

  const raw = new Database(process.env.DATABASE_PATH);
  raw.pragma("user_version = 0"); // a database that has never run the backfill
  backfillDashboardSeen(raw);
  assert.equal(db.select().from(users).all().find((u) => u.id === "L1").dashboardSeenAt.getTime(), created.getTime());
  assert.equal(raw.pragma("user_version", { simple: true }), 1);

  // Runs once: a member who signs up later and never opens the dashboard must stay "never entered".
  db.insert(users).values({ id: "L2", email: "l2@x.y", username: "l2", createdAt: ago(10) }).run();
  db.insert(subscriptions).values({ id: "s-L2", userId: "L2", provider: "fake", status: "active", currentPeriodEnd: new Date("2099-01-01") }).run();
  backfillDashboardSeen(raw);
  assert.equal(db.select().from(users).all().find((u) => u.id === "L2").dashboardSeenAt, null);
  raw.close();

  const r = membersReport(null, null, now);
  assert.equal(r.dead.neverStarted, 2); // b from the report test, plus the backfilled legacy member L1
  assert.equal(r.dead.lapsed, 1);
  // The first backfill also reached f (still NULL from the report test): now "seen at signup", so inside the grace period.
  // Only L2, who signed up after the backfill and never opened the dashboard, stays "never entered": reported, not "dead".
  assert.equal(r.dead.neverEntered, 1);
  assert.equal(r.dead.newlyJoined, 2); // c and f
});
