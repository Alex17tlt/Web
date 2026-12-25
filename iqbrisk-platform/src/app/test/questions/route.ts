import quizFile from "../../../../content/quiz.json";
import { corsHeaders, preflight } from "@/lib/cors";
import { getExperiment } from "@/lib/experiments";
import { getQuizFlow, getQuizFlows } from "@/lib/quiz-flows";
import { ACTIVE_TEST_EXPERIMENT, resolveExperimentFlow } from "@/lib/test-flows";

type QuizQuestion = { correct?: string };
type QuizFile = { questions?: QuizQuestion[] };

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** Quiz content for the browser. The correct answer stays in content/quiz.json. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const requestedFlow = url.searchParams.get("flow");
  const assign = url.searchParams.get("assign") === "1";
  const savedFlow = url.searchParams.get("saved");

  const experiment = getExperiment(ACTIVE_TEST_EXPERIMENT.id);
  const effectiveFlowId =
    !requestedFlow && assign
      ? resolveExperimentFlow(experiment, { savedFlow, random: Math.random() })
      : requestedFlow;

  const flow = getQuizFlow(effectiveFlowId);

  const quiz = quizFile as QuizFile & Record<string, unknown>;
  const questions = (quiz.questions ?? []).map(({ correct: _correct, ...rest }) => rest);

  return Response.json(
    {
      ...quiz,
      order: flow.order,
      flow: flow.id,
      flowName: flow.name,
      availableFlows: Object.keys(getQuizFlows()),
      splitVariants: [experiment.variantA, experiment.variantB],
      questions,
    },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
