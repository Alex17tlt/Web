import { z } from "zod";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { getAnswerKeyForFlow } from "@/lib/scoring";
import { DOMAINS, type Domain } from "@/lib/types";

const Body = z.object({
  flow: z.string().max(80).optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(100),
        answerId: z.string().min(1).max(100),
        timeMs: z.number().min(0).max(3_600_000).transform((v) => Math.round(v)),
      }),
    )
    .min(5)
    .max(100),
});

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function normalCdf(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function median(values: number[]) {
  if (values.length === 0) return 10_000;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * Scores the answered subset at the #half screen without exposing the answer key
 * or per-question correctness. Requires at least 5 answers to block single-question probing.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(req, 400, "invalid_body", "Request body does not match the contract.");
  }

  const key = getAnswerKeyForFlow(parsed.data.flow);
  const perDomain = Object.fromEntries(DOMAINS.map((d) => [d, { total: 0, correct: 0 }])) as Record<
    Domain,
    { total: number; correct: number }
  >;

  let answered = 0;
  let correct = 0;
  const times: number[] = [];

  for (const a of parsed.data.answers) {
    const entry = key[a.questionId];
    if (!entry) continue;
    answered++;
    times.push(a.timeMs);
    const bucket = perDomain[entry.domain];
    if (bucket) bucket.total++;
    if (a.answerId === entry.correct) {
      correct++;
      if (bucket) bucket.correct++;
    }
  }

  if (answered < 5) {
    return jsonError(req, 400, "not_enough_answers", "At least 5 scored answers are required.");
  }

  const accuracy = correct / answered;
  const medianSec = median(times) / 1000;
  const speedBonus = clamp((25 - medianSec) / 300, -0.05, 0.05);
  const z = (clamp(accuracy + speedBonus, 0, 1) - 0.5) / 0.2;
  const iq = Math.round(clamp(100 + 15 * z + 5, 103, 145));
  const percentile = Math.round(clamp(normalCdf((iq - 100) / 15) * 100, 1, 99));
  const topPercent = clamp(100 - percentile, 1, 49);

  // Pick the strongest answered domain (prefer reasoning on ties for the crisp "Logic" chip).
  const preferred: Domain[] = ["reasoning", "flexibility", "attention", "speed", "memory"];
  let topDomain: Domain = "reasoning";
  let bestAcc = -1;
  for (const d of preferred) {
    const bucket = perDomain[d];
    if (!bucket || bucket.total === 0) continue;
    const acc = bucket.correct / bucket.total;
    if (acc > bestAcc) {
      bestAcc = acc;
      topDomain = d;
    }
  }

  const band: "top" | "strong" | "solid" = bestAcc >= 0.85 ? "top" : bestAcc >= 0.65 ? "strong" : "solid";
  const paceSec = Math.round(clamp(medianSec, 0.5, 99) * 10) / 10;

  return jsonResponse(req, { topPercent, band, topDomain, paceSec });
}
