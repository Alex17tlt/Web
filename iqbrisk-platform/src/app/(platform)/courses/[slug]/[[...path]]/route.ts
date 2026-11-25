import { readFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { getCourse } from "@/lib/courses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "content", "courses");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

type Ctx = { params: Promise<{ slug: string; path?: string[] }> };

/** Member-only static course. Relative assets stay under /courses/<slug>/. */
export async function GET(_req: Request, { params }: Ctx) {
  await requireMember();
  const { slug, path: parts = [] } = await params;
  const course = getCourse(slug);
  if (!course) return new Response("Not found", { status: 404 });
  if (parts.length === 0) redirect(`/courses/${course.slug}/index.html`);

  if (parts.some((part) => part !== path.basename(part) || part === "." || part === "..")) {
    return new Response("Not found", { status: 404 });
  }

  const root = path.resolve(ROOT, course.slug);
  const file = path.resolve(root, ...parts);
  const relative = path.relative(root, file);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return new Response("Not found", { status: 404 });
  }

  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(file);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
