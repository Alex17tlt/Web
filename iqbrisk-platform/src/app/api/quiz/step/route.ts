import { z } from "zod";
import { corsHeaders, jsonError, preflight } from "@/lib/cors";
import { countryFrom } from "@/lib/geo";
import { CHECKOUT_TIME_STEP, MAX_CHECKOUT_SECONDS, funnelStepOk, recordCheckoutTime, recordFunnelStep } from "@/lib/funnel";

const Body = z.object({
  sessionId: z.string().trim(),
  step: z.string().trim().toLowerCase(),
  flow: z.string().trim().max(80).optional(),
  seconds: z.number().int().min(0).max(MAX_CHECKOUT_SECONDS).optional(),
});

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !funnelStepOk(parsed.data.sessionId, parsed.data.step)) {
    return jsonError(req, 400, "invalid_body", "Invalid step.");
  }
  const flow = parsed.data.flow || undefined;
  const country = countryFrom(req.headers) || undefined;
  if (parsed.data.step === CHECKOUT_TIME_STEP) {
    if (parsed.data.seconds == null) return jsonError(req, 400, "invalid_body", "Invalid step.");
    recordCheckoutTime(parsed.data.sessionId, parsed.data.seconds, flow, country);
  } else {
    recordFunnelStep(parsed.data.sessionId, parsed.data.step, flow, country);
  }
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}
