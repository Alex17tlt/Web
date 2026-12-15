import { readFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { withHeartbeat } from "@/lib/heartbeat-inject";
import { getTest } from "@/lib/tests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "content", "tests");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

type Ctx = { params: Promise<{ slug: string; path?: string[] }> };

/** Member-only static test. Relative assets stay under /tests/<slug>/. */
export async function GET(_req: Request, { params }: Ctx) {
  await requireMember();
  const { slug, path: parts = [] } = await params;
  const test = getTest(slug);
  if (!test) return new Response("Not found", { status: 404 });
  if (parts.length === 0) redirect(`/tests/${test.slug}/index.html`);

  if (parts.some((part) => part !== path.basename(part) || part === "." || part === "..")) {
    return new Response("Not found", { status: 404 });
  }

  const root = path.resolve(ROOT, test.slug);
  const file = path.resolve(root, ...parts);
  const relative = path.relative(root, file);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return new Response("Not found", { status: 404 });
  }

  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(file);
    const body = path.extname(file).toLowerCase() === ".html" ? withHeartbeat(data.toString("utf8")) : new Uint8Array(data);
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
