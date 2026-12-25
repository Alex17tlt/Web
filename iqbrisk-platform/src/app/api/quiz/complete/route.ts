import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { quizAttempts } from "@/db/schema";
import { loggerProvider, posthogLogger } from "@/instrumentation";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { captureServerEvent } from "@/lib/posthog-server";
import { scoreAttempt } from "@/lib/scoring";
import { UtmSchema, cleanUtm, utmEventProps } from "@/lib/utm";

const Body = z.object({
  quizVersion: z.string().min(1).max(50),
  flow: z.string().max(80).optional(),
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
  utm: UtmSchema,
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
  if (!parsed.success) {
    posthogLogger?.emit({
      body: "quiz_attempt_rejected",
      severityNumber: SeverityNumber.WARN,
      attributes: { reason: "invalid_body" },
    });
    after(async () => {
      await loggerProvider?.forceFlush().catch(() => {});
    });
    return jsonError(req, 400, "invalid_body", "Request body does not match the contract.");
  }

  const { quizVersion, flow, answers, startedAt, finishedAt, utm } = parsed.data;
  const activeFlow = flow || quizVersion;
  const score = scoreAttempt(answers, activeFlow);
  const utmTags = cleanUtm(utm);
  const id = crypto.randomUUID();

  db.insert(quizAttempts)
    .values({
      id,
      quizVersion: activeFlow,
      answers,
      iqScore: score.iq,
      percentile: score.percentile,
      domainScores: score.domains,
      utm: utmTags,
      startedAt: toDate(startedAt),
      finishedAt: toDate(finishedAt),
    })
    .run();

  posthogLogger?.emit({
    body: "quiz_attempt_saved",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      answer_count: answers.length,
      used_explicit_flow: Boolean(flow),
    },
  });
  await captureServerEvent({
    request: req,
    event: "quiz_attempt_completed",
    properties: { quiz_flow: activeFlow, answer_count: answers.length, ...utmEventProps(utmTags) },
  });
  after(async () => {
    await loggerProvider?.forceFlush().catch(() => {});
  });

  return jsonResponse(req, { attemptId: id });
}