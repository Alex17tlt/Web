import { config, offerFor } from "@/lib/config";
import { corsHeaders, preflight } from "@/lib/cors";
import { minorPerMajor } from "@/lib/format";
import { countryFrom, currencyFor } from "@/lib/geo";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** The quiz shows these numbers, so they always match what checkout charges. */
export function GET(req: Request) {
  const country = countryFrom(req.headers);
  const currency = currencyFor(country);
  const offer = offerFor(currency);
  return Response.json(
    {
      country,
      currency,
      trialDays: config.pricing.trialDays,
      trialCents: offer.trialCents,
      monthlyCents: offer.monthlyCents,
      oldCents: offer.oldCents,
      minor: minorPerMajor(currency),
      skip: config.quizSkip,
    },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
