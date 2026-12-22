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
const { users, subscriptions, gameResults, activityLog, xpEvents, memberActivity, checkouts, funnelEvents, quizAttempts } = await import("../src/db/schema.ts");
const { classifyDead, classifyEngagement, summarizeTime, summarizePastDue, levelDistribution, subscriptionCoversDay, DEAD_GRACE_DAYS, LAPSE_DAYS } = await import("../src/lib/members-metrics.ts");
const { LEVEL_THRESHOLDS, levelForXp } = await import("../src/lib/game-results.ts");
const { recordHeartbeat } = await import("../src/lib/heartbeat.ts");
const { membersDynamics, membersReport } = await import("../src/lib/members-report.ts");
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

test("subscriptionCoversDay ends a canceled subscription at canceledAt and keeps canceling members until period end", () => {
  const start = new Date("2026-06-06T00:00:00Z");
  const end = new Date("2026-06-07T00:00:00Z");
  const sub = (over) => ({
    status: "active",
    createdAt: new Date("2026-06-01T00:00:00Z"),
    canceledAt: null,
    currentPeriodEnd: new Date("2026-06-20T00:00:00Z"),
    ...over,
  });
  assert.equal(subscriptionCoversDay(sub(), start, end), true);
  assert.equal(subscriptionCoversDay(sub({ createdAt: new Date("2026-06-06T12:00:00Z") }), start, end), true);
  assert.equal(subscriptionCoversDay(sub({ createdAt: end }), start, end), false);
  assert.equal(subscriptionCoversDay(sub({ currentPeriodEnd: start }), start, end), false);
  assert.equal(subscriptionCoversDay(sub({ status: "canceled", canceledAt: new Date("2026-06-06T01:00:00Z"), currentPeriodEnd: new Date("2026-12-01") }), start, end), true);
  assert.equal(subscriptionCoversDay(sub({ status: "canceled", canceledAt: new Date("2026-06-05T00:00:00Z"), currentPeriodEnd: new Date("2026-12-01") }), start, end), false);
  assert.equal(subscriptionCoversDay(sub({ status: "canceling", canceledAt: new Date("2026-06-01T00:00:00Z") }), start, end), true);
  assert.equal(subscriptionCoversDay(sub({ status: "canceled", canceledAt: null, currentPeriodEnd: new Date("2026-06-05T00:00:00Z") }), start, end), false);
  assert.equal(subscriptionCoversDay(sub({ status: "canceled", canceledAt: null, currentPeriodEnd: new Date("2026-06-08T00:00:00Z") }), start, end), true);
});

test("membersDynamics counts who was a member that day and the share who played", () => {
  const at = (iso) => new Date(iso);
  const user = (id) => db.insert(users).values({ id, email: `${id}@x.y`, username: id }).run();
  user("dyn-a");
  user("dyn-g");
  user("dyn-r");
  user("dyn-x");
  db.insert(subscriptions).values({ id: "s-dyn-a", userId: "dyn-a", provider: "fake", status: "active", createdAt: at("2026-05-31T21:00:00Z"), currentPeriodEnd: at("2099-01-01T00:00:00Z") }).run();
  db.insert(subscriptions).values({ id: "s-dyn-g", userId: "dyn-g", provider: "fake", status: "canceled", createdAt: at("2026-05-01T00:00:00Z"), canceledAt: at("2026-06-06T09:00:00Z"), currentPeriodEnd: at("2099-01-01T00:00:00Z") }).run();
  db.insert(subscriptions).values({ id: "s-dyn-r-old", userId: "dyn-r", provider: "fake", status: "canceled", createdAt: at("2026-05-01T00:00:00Z"), canceledAt: at("2026-05-15T00:00:00Z"), currentPeriodEnd: at("2026-05-15T00:00:00Z") }).run();
  db.insert(subscriptions).values({ id: "s-dyn-r", userId: "dyn-r", provider: "fake", status: "active", createdAt: at("2026-06-08T07:00:00Z"), currentPeriodEnd: at("2099-01-01T00:00:00Z") }).run();
  db.insert(gameResults).values({ id: "dyn-game-a", userId: "dyn-a", game: "schulte", level: 3, score: 1000, createdAt: at("2026-06-06T10:00:00Z") }).run();
  db.insert(gameResults).values({ id: "dyn-game-x", userId: "dyn-x", game: "schulte", level: 3, score: 1000, createdAt: at("2026-06-06T10:00:00Z") }).run();
  for (const row of [
    { id: "dyn-time-a", userId: "dyn-a", seconds: 120 },
    { id: "dyn-time-g", userId: "dyn-g", seconds: 60 },
    { id: "dyn-time-r", userId: "dyn-r", seconds: 600 },
    { id: "dyn-time-x", userId: "dyn-x", seconds: 9999 },
  ]) {
    db.insert(memberActivity).values({ ...row, day: "2026-06-06", lastBeatAt: at("2026-06-06T10:00:00Z") }).run();
  }

  const view = membersDynamics("2026-06-04", "2026-06-10");
  const on = (day) => view.days.indexOf(day);
  assert.deepEqual(view.days, ["2026-06-04", "2026-06-05", "2026-06-06", "2026-06-07", "2026-06-08", "2026-06-09", "2026-06-10"]);
  assert.equal(view.note, null);
  assert.equal(view.series.activeMembers[on("2026-06-04")], 2);
  assert.equal(view.series.gameRate[on("2026-06-04")], 0);
  assert.equal(view.series.activeMembers[on("2026-06-06")], 2);
  assert.equal(view.series.gameRate[on("2026-06-06")], 50);
  assert.equal(view.series.testRate[on("2026-06-06")], 0);
  assert.equal(view.series.avgMinutes[on("2026-06-06")], 1.5);
  assert.equal(view.series.medianMinutes[on("2026-06-06")], 1.5);
  assert.equal(view.series.activeMembers[on("2026-06-07")], 1);
  assert.equal(view.series.gameRate[on("2026-06-07")], 0);
  assert.equal(view.series.activeMembers[on("2026-06-08")], 2);
  assert.equal(view.series.avgMinutes[on("2026-06-08")], null);
});

test("membersReport and membersDynamics filter by flow via funnel_events with quiz_attempts fallback", () => {
  const at = (iso) => new Date(iso);
  const future = at("2099-01-01T00:00:00Z");
  const makeAttempt = (id, quizVersion) => {
    db.insert(quizAttempts).values({ id, quizVersion, answers: [], iqScore: 110, percentile: 75, domainScores: {} }).run();
  };
  const makeMember = (id, { checkoutId, funnelSessionId, quizVersion, seenDaysAgo = 30 }) => {
    db.insert(users).values({ id, email: `${id}@x.y`, username: id, dashboardSeenAt: ago(seenDaysAgo) }).run();
    if (checkoutId) {
      const attemptId = `att-${id}`;
      makeAttempt(attemptId, quizVersion);
      db.insert(checkouts).values({
        id: checkoutId,
        attemptId,
        email: `${id}@x.y`,
        locale: "en",
        provider: "fake",
        amountCents: 100,
        currency: "USD",
        consentAt: at("2026-07-01T00:00:00Z"),
        funnelSessionId: funnelSessionId ?? null,
      }).run();
    }
    db.insert(subscriptions).values({
      id: `s-${id}`,
      userId: id,
      checkoutId: checkoutId ?? null,
      provider: "fake",
      status: "active",
      createdAt: at("2026-07-01T00:00:00Z"),
      currentPeriodEnd: future,
    }).run();
  };

  // fl-quiz: funnel_events says "quiz" (overrides quizVersion="default") and earliest event wins over a later stray event
  makeMember("fl-quiz", { checkoutId: "c-fl-quiz", funnelSessionId: "sess-fl-quiz-1", quizVersion: "default" });
  db.insert(funnelEvents).values({ id: "fe-1", sessionId: "sess-fl-quiz-1", step: "q01", flow: "quiz", createdAt: at("2026-07-01T00:00:00Z") }).run();
  db.insert(funnelEvents).values({ id: "fe-2", sessionId: "sess-fl-quiz-1", step: "dashboard", flow: "default", createdAt: at("2026-07-01T01:00:00Z") }).run();

  // fl-test: funnel_events says "default"
  makeMember("fl-test", { checkoutId: "c-fl-test", funnelSessionId: "sess-fl-test-1", quizVersion: "v1" });
  db.insert(funnelEvents).values({ id: "fe-3", sessionId: "sess-fl-test-1", step: "q01", flow: "default", createdAt: at("2026-07-01T00:00:00Z") }).run();

  // fl-fb-quiz: no funnelSessionId, falls back to quizAttempts.quizVersion="quiz"
  makeMember("fl-fb-quiz", { checkoutId: "c-fl-fb-quiz", funnelSessionId: null, quizVersion: "quiz" });

  // fl-unatt: no checkoutId -> appears in "all" only
  makeMember("fl-unatt", { checkoutId: null });

  // fl-unknown: unknown quizVersion and no funnel events -> appears in "all" only
  makeMember("fl-unknown", { checkoutId: "c-fl-unknown", funnelSessionId: null, quizVersion: "v1" });

  db.insert(gameResults).values({ id: "g-fl-quiz", userId: "fl-quiz", game: "schulte", level: 5, score: 25000, createdAt: ago(1) }).run();
  db.insert(activityLog).values({ id: "a-fl-test", userId: "fl-test", kind: "test", ref: "iq", createdAt: ago(1) }).run();

  const quiz = membersReport(ago(7), null, now, "quiz");
  assert.equal(quiz.activeMembers, 2); // fl-quiz + fl-fb-quiz
  assert.deepEqual(quiz.engagement, { games: 1, tests: 0, lessons: 0, none: 1 });
  assert.equal(quiz.dead.neverStarted, 1); // fl-fb-quiz
  assert.equal(quiz.levels.reduce((s, l) => s + l.count, 0), 2);

  const testFlow = membersReport(ago(7), null, now, "default");
  assert.equal(testFlow.activeMembers, 1); // fl-test
  assert.deepEqual(testFlow.engagement, { games: 0, tests: 1, lessons: 0, none: 0 });
  assert.equal(testFlow.dead.neverStarted, 0);
  assert.equal(testFlow.levels.reduce((s, l) => s + l.count, 0), 1);

  const dynQuiz = membersDynamics("2026-07-05", "2026-07-05", "quiz");
  assert.equal(dynQuiz.series.activeMembers[0], 2);
  const dynDefault = membersDynamics("2026-07-05", "2026-07-05", "default");
  assert.equal(dynDefault.series.activeMembers[0], 1);
  const dynAll = membersDynamics("2026-07-05", "2026-07-05", null);
  assert.ok(dynAll.series.activeMembers[0] >= 5);
});
