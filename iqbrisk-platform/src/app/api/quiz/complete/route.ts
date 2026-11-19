import { z } from "zod";
import { db } from "@/db";
import { quizAttempts } from "@/db/schema";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { scoreAttempt } from "@/lib/scoring";

const Body = z.object({
  quizVersion: z.string().min(1).max(50),
  startedAt: z.string().max(40).optional(),
  finishedAt: z.string().max(40).optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(100),
        answerId: z.string().min(1).max(100),
        timeMs: z.number().min(0).max(3_600_000).transform((v) => Math.round(v)),
      }),
    )
    .min(1)
    .max(500),
  utm: z.record(z.string(), z.string().max(300)).optional(),
});

const toDate = (v?: string) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(req, 400, "invalid_body", "Request body does not match the contract.");

  const { quizVersion, answers, startedAt, finishedAt, utm } = parsed.data;
  const score = scoreAttempt(answers);
  const id = crypto.randomUUID();

  db.insert(quizAttempts)
    .values({
      id,
      quizVersion,
      answers,
      iqScore: score.iq,
      percentile: score.percentile,
      domainScores: score.domains,
      utm: utm ?? null,
      startedAt: toDate(startedAt),
      finishedAt: toDate(finishedAt),
    })
    .run();

  return jsonResponse(req, { attemptId: id });
}