import quizFile from "../../../../content/quiz.json";
import { corsHeaders, preflight } from "@/lib/cors";
import { getExperiment } from "@/lib/experiments";
import { getQuizFlow, getQuizFlows } from "@/lib/quiz-flows";
import { ACTIVE_TEST_EXPERIMENT, STEP_Q18_EXPERIMENT, resolveExperimentFlow } from "@/lib/test-flows";

type QuizQuestion = { id?: string; correct?: string };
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
  const rawQuestions = quiz.questions ?? [];
  const hasQ18VariantB = rawQuestions.some((q) => q.id === STEP_Q18_EXPERIMENT.variantB);

  const q18Experiment = getExperiment(STEP_Q18_EXPERIMENT.id);
  const requestedQ18 = url.searchParams.get("q18");
  const savedQ18 = url.searchParams.get("savedQ18");
  const validQ18 = new Set<string>([STEP_Q18_EXPERIMENT.variantA, STEP_Q18_EXPERIMENT.variantB]);

  const effectiveQ18 = !hasQ18VariantB
    ? STEP_Q18_EXPERIMENT.variantA
    : requestedQ18 && validQ18.has(requestedQ18)
      ? requestedQ18
      : resolveExperimentFlow(q18Experiment, { savedFlow: savedQ18, random: Math.random() });

  // Substitute only the Q3 slot in a shallow copy so flow.order and st.flow stay untouched.
  const order =
    effectiveQ18 === STEP_Q18_EXPERIMENT.variantB
      ? flow.order.map((id) => (id === STEP_Q18_EXPERIMENT.slotStep ? STEP_Q18_EXPERIMENT.variantB : id))
      : flow.order;

  const questions = rawQuestions.map(({ correct: _correct, ...rest }) => rest);

  return Response.json(
    {
      ...quiz,
      order,
      flow: flow.id,
      flowName: flow.name,
      availableFlows: Object.keys(getQuizFlows()),
      splitVariants: [experiment.variantA, experiment.variantB],
      stepVariants: { [STEP_Q18_EXPERIMENT.slotStep]: effectiveQ18 },
      q18Variants: [STEP_Q18_EXPERIMENT.variantA, STEP_Q18_EXPERIMENT.variantB],
      questions,
    },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
