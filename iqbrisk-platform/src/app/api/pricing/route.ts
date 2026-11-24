import { config } from "@/lib/config";
import { corsHeaders, preflight } from "@/lib/cors";
import { countryFrom, currencyFor } from "@/lib/geo";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** The quiz shows these numbers, so they always match what checkout charges. */
export function GET(req: Request) {
  const country = countryFrom(req.headers);
  const { trialDays, trialCents, monthlyCents } = config.pricing;
  return Response.json(
    { country, currency: currencyFor(country), trialDays, trialCents, monthlyCents, skip: config.quizSkip },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
