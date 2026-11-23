import { timingSafeEqual } from "node:crypto";
import { config } from "@/lib/config";
import { runScheduledJobs } from "@/lib/jobs";

function authorized(req: Request) {
  if (!config.cronSecret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${config.cronSecret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Called every ~15 min by a server timer (deploy phase); locally with curl. */
export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await runScheduledJobs());
}
