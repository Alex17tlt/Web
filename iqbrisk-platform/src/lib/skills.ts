import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, skillEvents } from "@/db/schema";
import { DAY_MS, dateKey } from "@/lib/activity";
import type { PerformanceTier } from "@/lib/games";
import { DOMAINS, type Domain } from "@/lib/types";

/*
 * Skill scores start at the member's quiz result and grow a little with practice.
 * They never go down, and several caps stop anyone from inflating them. Tune here.
 */
export const SKILL_CEILING = 99;
const GAME_STEP = 0.8; // points for a diamond game, before dampening
const TEST_STEP = 2.0; // points for a top test result
const GAME_QUALITY: Record<PerformanceTier, number> = { bronze: 0.25, silver: 0.5, gold: 0.8, diamond: 1 };
const REPEAT_DAMPING = [1, 0.5, 0.25, 0.1]; // same game again on the same day
const DAILY_CAP = 2.0; // per domain per UTC day
const LIFETIME_CAP = 20; // total growth over the starting score, per domain
const TAPER_RANGE = 20; // gains shrink in the last 20 points below the ceiling
const TEST_COOLDOWN_DAYS = 7;
export const RECENT_DAYS = 14;

export interface SkillScore {
  baseline: number;
  /** Whole-number score shown on the circle (never above 99, never below the starting score). */
  current: number;
  /** Progress toward the next whole point, 0 to 1. */
  fraction: number;
  /** Points gained in the last 14 days, one decimal. 0 when under 0.1. */
  recentGain: number;
  /** Points gained since UTC midnight, one decimal. 0 when under 0.1. */
  todayGain: number;
}

const whole = (v: number) => Math.floor(v + 1e-9);
const tenth = (v: number) => (v >= 0.05 ? Math.max(0.1, Math.round(v * 10) / 10) : 0);

export type SkillScores = Record<Domain, SkillScore>;

export const testQuality = (pct: number) => (pct >= 80 ? 1 : pct >= 60 ? 0.8 : pct >= 40 ? 0.5 : 0.3);
export const gameQuality = (tier: PerformanceTier) => GAME_QUALITY[tier];

function baselineScores(userId: string): Record<Domain, number> {
  const first = db
    .select({ scores: quizAttempts.domainScores })
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId))
    .orderBy(asc(quizAttempts.createdAt))
    .limit(1)
    .get();
  return Object.fromEntries(DOMAINS.map((d) => [d, first?.scores?.[d] ?? 50])) as Record<Domain, number>;
}

function eventsFor(userId: string, domain?: Domain) {
  return db
    .select()
    .from(skillEvents)
    .where(domain ? and(eq(skillEvents.userId, userId), eq(skillEvents.domain, domain)) : eq(skillEvents.userId, userId))
    .all();
}

export function getSkillScores(userId: string): SkillScores {
  const baseline = baselineScores(userId);
  const events = eventsFor(userId);
  const since = Date.now() - RECENT_DAYS * DAY_MS;
  const startOfDay = new Date(`${dateKey(new Date())}T00:00:00.000Z`).getTime();
  const out = {} as SkillScores;
  for (const d of DOMAINS) {
    const mine = events.filter((e) => e.domain === d);
    const total = mine.reduce((s, e) => s + e.delta, 0);
    const recent = mine.filter((e) => e.createdAt.getTime() >= since).reduce((s, e) => s + e.delta, 0);
    const today = mine.filter((e) => e.createdAt.getTime() >= startOfDay).reduce((s, e) => s + e.delta, 0);
    const exact = Math.min(SKILL_CEILING, baseline[d] + total);
    out[d] = {
      baseline: Math.round(baseline[d]),
      current: Math.max(Math.round(baseline[d]), whole(exact)),
      fraction: exact >= SKILL_CEILING ? 0 : Math.max(0, exact - whole(exact)),
      recentGain: tenth(recent),
      todayGain: tenth(today),
    };
  }
  return out;
}

export interface SkillCredit {
  domain: Domain;
  /** Points actually added after all caps (can be 0). */
  applied: number;
  before: number;
  after: number;
}

/** Adds a small capped gain for a game or test result. Returns what was applied. */
export function creditSkill(userId: string, domain: Domain, source: string, quality: number, kind: "game" | "test"): SkillCredit {
  const baseline = baselineScores(userId)[domain];
  const mine = eventsFor(userId, domain);
  const total = mine.reduce((s, e) => s + e.delta, 0);
  const current = Math.min(SKILL_CEILING, baseline + total);
  const before = whole(current);

  const startOfDay = new Date(`${dateKey(new Date())}T00:00:00.000Z`);
  const today = mine.filter((e) => e.createdAt >= startOfDay);
  const todayGain = today.reduce((s, e) => s + e.delta, 0);
  const sameSourceToday = today.filter((e) => e.source === source).length;

  let applied = 0;
  const coolingDown =
    kind === "test" && mine.some((e) => e.source === source && e.createdAt.getTime() > Date.now() - TEST_COOLDOWN_DAYS * DAY_MS);
  if (!coolingDown) {
    const step = kind === "game" ? GAME_STEP : TEST_STEP;
    const damp = kind === "game" ? REPEAT_DAMPING[Math.min(sameSourceToday, REPEAT_DAMPING.length - 1)] : 1;
    const taper = Math.min(1, Math.max(0, (SKILL_CEILING - current) / TAPER_RANGE));
    const raw = step * Math.max(0, Math.min(1, quality)) * damp * taper;
    applied = Math.min(raw, DAILY_CAP - todayGain, LIFETIME_CAP - total, SKILL_CEILING - current);
  }

  if (applied >= 0.01) {
    db.insert(skillEvents).values({ id: crypto.randomUUID(), userId, domain, delta: applied, source }).run();
  } else {
    applied = 0;
  }
  return { domain, applied, before, after: whole(Math.min(SKILL_CEILING, current + applied)) };
}

