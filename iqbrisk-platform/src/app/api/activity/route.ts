import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { recordActivity } from "@/lib/activity";
import { COURSES } from "@/lib/courses";
import { awardAchievements } from "@/lib/achievements-db";
import { creditSkill, testQuality } from "@/lib/skills";
import { TESTS, testDomain } from "@/lib/tests";
import { hasAccess, getLatestSubscription } from "@/lib/queries";

export const runtime = "nodejs";

const Body = z.object({
  kind: z.enum(["test", "lesson"]),
  ref: z.string().max(80),
  score: z.number().int().min(0).max(1000).nullish(),
  pct: z.number().min(0).max(100).nullish(),
});

/** Called by the static test and course pages when a member finishes something. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const sub = getLatestSubscription(user.id);
  if (!sub || !hasAccess(sub)) return new Response(null, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { kind, ref, score, pct } = parsed.data;

  if (kind === "test") {
    if (!TESTS.some((t) => t.slug === ref)) return new Response(null, { status: 400 });
  } else {
    const [slug, index] = ref.split(":");
    const course = COURSES.find((c) => c.slug === slug);
    const i = Number(index);
    if (!course || !Number.isInteger(i) || i < 0 || i >= course.lessons) return new Response(null, { status: 400 });
  }

  const isNew = recordActivity(user.id, kind, ref, kind === "test" ? (score ?? null) : null, kind === "test" && pct != null ? Math.round(pct) : null);
  const domain = kind === "test" ? testDomain(ref) : undefined;
  if (isNew && domain && pct != null) creditSkill(user.id, domain, `test:${ref}`, testQuality(pct), "test");
  if (isNew) awardAchievements(user.id); // shown on the member's next dashboard visit
  return new Response(null, { status: 204 });
}
