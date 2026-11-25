// Shared by server and browser code: keep this file free of server-only imports.
export const COURSES = [
  { slug: "beyond-iq", msg: "beyondIq", lessons: 7 },
  { slug: "sharp-mind", msg: "sharpMind", lessons: 6 },
] as const;

export type CourseSlug = (typeof COURSES)[number]["slug"];

export function getCourse(slug: string) {
  return COURSES.find((c) => c.slug === slug);
}
