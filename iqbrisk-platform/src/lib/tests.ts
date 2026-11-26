// Shared by server and browser code: keep this file free of server-only imports.
export const TESTS = [
  { slug: "quick-iq", msg: "quickIq", questions: 15, minutes: 12 },
  { slug: "spatial-thinking", msg: "spatial", questions: 14, minutes: 14 },
] as const;

export type TestSlug = (typeof TESTS)[number]["slug"];

export function getTest(slug: string) {
  return TESTS.find((t) => t.slug === slug);
}
