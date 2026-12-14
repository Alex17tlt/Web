// Shared by server and browser code: keep this file free of server-only imports.
export const TESTS = [
  { slug: "quick-iq", msg: "quickIq", questions: 15, minutes: 12 },
  { slug: "spatial-thinking", msg: "spatial", questions: 14, minutes: 14 },
  { slug: "matrix-reasoning", msg: "matrixReasoning", questions: 13, minutes: 12 },
  { slug: "memory-capacity", msg: "memoryCapacity", questions: 13, minutes: 10 },
  { slug: "verbal-intelligence", msg: "verbalIntelligence", questions: 20, minutes: 14 },
  { slug: "visual-memory", msg: "visualMemory", questions: 6, minutes: 10 },
  { slug: "focus-concentration", msg: "focusConcentration", questions: 5, minutes: 8 },
  { slug: "emotional-intelligence", msg: "emotionalIntelligence", questions: 5, minutes: 10 },
  { slug: "decision-style", msg: "decisionStyle", questions: 5, minutes: 8 },
  { slug: "planning-strategy", msg: "planningStrategy", questions: 4, minutes: 10 },
] as const;

export type TestSlug = (typeof TESTS)[number]["slug"];

export function getTest(slug: string) {
  return TESTS.find((t) => t.slug === slug);
}
