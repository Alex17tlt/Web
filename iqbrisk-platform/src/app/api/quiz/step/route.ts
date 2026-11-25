import { z } from "zod";
import { corsHeaders, jsonError, preflight } from "@/lib/cors";
import { funnelStepOk, recordFunnelStep } from "@/lib/funnel";

const Body = z.object({
  sessionId: z.string().trim(),
  step: z.string().trim().toLowerCase(),
});

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !funnelStepOk(parsed.data.sessionId, parsed.data.step)) {
    return jsonError(req, 400, "invalid_body", "Invalid step.");
  }
  recordFunnelStep(parsed.data.sessionId, parsed.data.step);
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}
