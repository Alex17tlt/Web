import { createHash } from "node:crypto";
import type { Domain } from "./types";

export const MEAN = 100;
export const SD = 15;

/** Normal curve height at `iq`, scaled so the peak is 1. */
export function curveHeight(iq: number) {
  return Math.exp(-((iq - MEAN) ** 2) / (2 * SD * SD));
}

/** Rank "around Nth out of 100". Always at least 1st. */
export function rankInRoom(percentile: number) {
  return Math.max(1, 100 - Math.round(percentile));
}

export type IqRange = "aboveAverage" | "high" | "superior" | "veryHigh";

/** Every range is a positive label: scores are always 103 or above. */
export function iqRange(iq: number): IqRange {
  if (iq >= 130) return "veryHigh";
  if (iq >= 120) return "superior";
  if (iq >= 110) return "high";
  return "aboveAverage";
}

export type SkillTier = "building" | "solid" | "strong" | "exceptional";

/** Domain scores run 35-99, so even the lowest tier reads as growth, not failure. */
export function skillTier(score: number): SkillTier {
  if (score >= 85) return "exceptional";
  if (score >= 70) return "strong";
  if (score >= 50) return "solid";
  return "building";
}

/**
 * ESTIMATE, NOT MEASURED. We have no per-country norms, so this nudges the global
 * percentile by a small amount that is stable for each country. Swap this function
 * for real data (or remove the local card) in one place.
 */
export function localPercentile(percentile: number, country: string) {
  const offset = 1 + ((country.charCodeAt(0) + country.charCodeAt(1)) % 2); // +1 or +2
  return Math.min(99, Math.round(percentile) + offset);
}

/** Short, stable code for the invite link. No database column needed. */
export function referralCode(userId: string) {
  return createHash("sha256").update(`ref:${userId}`).digest("base64url").slice(0, 7).toLowerCase();
}

/** Where each skill is trained. Reasoning has no game, so it points at the matrix test. */
export const SKILL_ACTIONS: Record<
  Domain,
  { kind: "game"; slug: string; msg: string } | { kind: "test"; slug: string; msg: string }
> = {
  reasoning: { kind: "test", slug: "matrix-reasoning", msg: "matrixReasoning" },
  memory: { kind: "game", slug: "n-back", msg: "nback" },
  attention: { kind: "game", slug: "schulte", msg: "schulte" },
  speed: { kind: "game", slug: "symbol-match", msg: "symbolMatch" },
  flexibility: { kind: "game", slug: "stroop-switch", msg: "stroopSwitch" },
};
