// Shared by server and browser code: keep this file free of server-only imports.
import type { Domain } from "./types";

export const TESTS = [
  { slug: "quick-iq", msg: "quickIq", domain: "reasoning", questions: 15, minutes: 12 },
  { slug: "spatial-thinking", msg: "spatial", domain: "reasoning", questions: 14, minutes: 14 },
  { slug: "matrix-reasoning", msg: "matrixReasoning", domain: "reasoning", questions: 13, minutes: 12 },
  { slug: "memory-capacity", msg: "memoryCapacity", domain: "memory", questions: 13, minutes: 10 },
  { slug: "verbal-intelligence", msg: "verbalIntelligence", questions: 20, minutes: 14 },
  { slug: "visual-memory", msg: "visualMemory", domain: "memory", questions: 6, minutes: 10 },
  { slug: "focus-concentration", msg: "focusConcentration", domain: "attention", questions: 5, minutes: 8 },
  { slug: "emotional-intelligence", msg: "emotionalIntelligence", questions: 5, minutes: 10 },
  { slug: "decision-style", msg: "decisionStyle", questions: 5, minutes: 8 },
  { slug: "planning-strategy", msg: "planningStrategy", questions: 4, minutes: 10 },
  { slug: "mastermind", msg: "mastermind", domain: "reasoning", questions: 5, minutes: 12 },
  { slug: "blind-spots", msg: "blindSpots", questions: 5, minutes: 10 },
  { slug: "leadership-style", msg: "leadershipStyle", questions: 5, minutes: 12 },
  { slug: "negotiation-style", msg: "negotiationStyle", questions: 5, minutes: 12 },
  { slug: "mental-flexibility", msg: "mentalFlexibility", domain: "flexibility", questions: 5, minutes: 11 },
] as const;

/** Blueprint skill a test trains. Tests without one (personality, decisions) do not move a skill score. */
export function testDomain(slug: string): Domain | undefined {
  const t = TESTS.find((x) => x.slug === slug) as { domain?: Domain } | undefined;
  return t?.domain;
}

export type TestSlug = (typeof TESTS)[number]["slug"];

export function getTest(slug: string) {
  return TESTS.find((t) => t.slug === slug);
}
