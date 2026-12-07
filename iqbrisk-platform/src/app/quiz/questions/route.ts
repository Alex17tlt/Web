import quizFile from "../../../../content/quiz.json";
import { corsHeaders, preflight } from "@/lib/cors";
import { getQuizFlow, getQuizFlows } from "@/lib/quiz-flows";

type QuizQuestion = { correct?: string };
type QuizFile = { questions?: QuizQuestion[] };

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** Quiz content for the browser. Defaults to the "quiz" flow for the /quiz experiment. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const requestedFlow = url.searchParams.get("flow") || "quiz";
  const flow = getQuizFlow(requestedFlow);

  const quiz = quizFile as QuizFile & Record<string, unknown>;
  const questions = (quiz.questions ?? []).map(({ correct: _correct, ...rest }) => rest);

  return Response.json(
    {
      ...quiz,
      order: flow.order,
      flow: flow.id,
      flowName: flow.name,
      availableFlows: Object.keys(getQuizFlows()),
      questions,
    },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
