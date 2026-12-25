import quizFile from "../../content/quiz.json";
import flowsFile from "../../content/quiz-flows.json";

export type QuizFlow = {
  id: string;
  name: string;
  description?: string;
  order: string[];
};

export const NON_QUIZ_SCREENS = new Set([
  "mword",
  "mnum1",
  "lk1",
  "mnum2",
  "half",
  "lk2",
  "mshp",
  "form",
  "mnum3",
  "almost",
  "lk3",
  "lk4",
  "edu",
  "confirm",
]);

export const TAIL_SCREENS = ["analyzing", "email", "offer", "done"];

export const AFTER_QUIZ_STEPS = [
  "analyzing",
  "email",
  "offer",
  "checkout",
  "pay_click",
  "trial",
  "upsell",
  "dashboard",
];

/** Combined /test analytics filter: current quiz, historical Q2 ids, and the horizon halfway split. */
export const TEST_ANALYTICS_FLOW = "test";
export const TEST_SPLIT_VARIANT = "horizon";
export const TEST_CIRCLES_VARIANT = "circles";
export const TEST_RETIRED_VARIANT = "triangles";
export const TEST_SPLIT_FLOWS = ["default", TEST_SPLIT_VARIANT, TEST_CIRCLES_VARIANT, TEST_RETIRED_VARIANT] as const;
export const TEST_HISTORICAL_FLOWS = [TEST_CIRCLES_VARIANT, TEST_RETIRED_VARIANT] as const;

export function isTestStoredFlow(flowId?: string | null): boolean {
  return Boolean(flowId && (TEST_SPLIT_FLOWS as readonly string[]).includes(flowId));
}

export function isHistoricalTestFlow(flowId?: string | null): boolean {
  return Boolean(flowId && (TEST_HISTORICAL_FLOWS as readonly string[]).includes(flowId));
}

/** Historical Q2 URLs (`circles`, `triangles`) resolve to the combined /test funnel. */
export function normalizeAnalyticsFlow(flowId?: string | null): string {
  if (!flowId || flowId === "all") return "all";
  if (flowId === TEST_ANALYTICS_FLOW || isHistoricalTestFlow(flowId)) return TEST_ANALYTICS_FLOW;
  return flowId;
}

export const SCREEN_LABELS: Record<string, string> = {
  mword: "Запомнить слово",
  mnum1: "Запомнить числа",
  lk1: "Согласие",
  mnum2: "Запомнить числа (2)",
  half: "Середина",
  lk2: "Согласие (2)",
  mshp: "Запомнить фигуры",
  form: "Когнитивный профиль формируется",
  mnum3: "Запомнить числа (3)",
  almost: "Почти готово",
  lk3: "Согласие (3)",
  lk4: "Согласие (4)",
  edu: "Образование",
  confirm: "Подтвердить ответы",
  email: "Сбор почты",
  analyzing: "Анализ результатов",
  offer: "Оффер",
  checkout: "Увидели варианты оплаты",
  pay_click: "Нажали один из способов оплаты",
  trial: "Купили триал",
  upsell: "Купили апсел",
  dashboard: "Вошли в платформу",
};

/**
 * Memory questions and the prompt screens they require.
 * A question must not appear before its prompt.
 */
export const MEMORY_COUPLINGS: Record<string, string> = {
  q06: "mnum1",
  q14: "mnum2",
  q21: "mshp",
  q28: "mnum3",
  q33: "mword",
};

type QuizJson = {
  order?: string[];
  questions?: { id: string }[];
  flows?: Record<string, { name?: string; description?: string; order?: string[] }>;
};

type FlowsJson = {
  flows?: Record<string, { name?: string; description?: string; order?: string[] }>;
};

const QUIZ_DATA = quizFile as QuizJson;
const FLOWS_DATA = flowsFile as FlowsJson;

const KNOWN_QUESTION_IDS = new Set((QUIZ_DATA.questions ?? []).map((q) => q.id));

export type FlowValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export function validateFlowOrder(order: unknown): FlowValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(order) || order.length === 0) {
    return { valid: false, errors: ["Order must be a non-empty array of screen IDs."], warnings: [] };
  }

  const seen = new Set<string>();
  const indices = new Map<string, number>();
  let questionCount = 0;

  order.forEach((id, index) => {
    if (typeof id !== "string") {
      errors.push(`Step at index ${index} is not a string.`);
      return;
    }
    if (seen.has(id)) {
      errors.push(`Duplicate screen ID "${id}" at index ${index}.`);
      return;
    }
    seen.add(id);
    indices.set(id, index);

    if (KNOWN_QUESTION_IDS.has(id)) {
      questionCount++;
    } else if (!NON_QUIZ_SCREENS.has(id) && !TAIL_SCREENS.includes(id)) {
      errors.push(`Unknown screen ID "${id}" at index ${index}.`);
    }
  });

  if (questionCount === 0) {
    errors.push("Flow must contain at least 1 question for scoring.");
  }

  // Check memory prompt couplings
  for (const [questionId, promptId] of Object.entries(MEMORY_COUPLINGS)) {
    const qIndex = indices.get(questionId);
    const pIndex = indices.get(promptId);

    if (qIndex !== undefined) {
      if (pIndex === undefined) {
        errors.push(`Question "${questionId}" requires memory prompt "${promptId}", but it is missing from the flow.`);
      } else if (pIndex >= qIndex) {
        errors.push(
          `Question "${questionId}" (index ${qIndex}) appears before its memory prompt "${promptId}" (index ${pIndex}). Prompt must precede question.`,
        );
      }
    } else if (pIndex !== undefined) {
      warnings.push(`Memory prompt "${promptId}" is in the flow, but its question "${questionId}" was not included.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/** Returns all configured flows, merging flows.json and quiz.json. */
export function getQuizFlows(): Record<string, QuizFlow> {
  const flows: Record<string, QuizFlow> = {};

  // 1. Base default from quiz.json order
  const defaultOrder = Array.isArray(QUIZ_DATA.order) ? QUIZ_DATA.order : [];
  flows.default = {
    id: "default",
    name: "Основная воронка",
    description: "Стандартный поток квиза",
    order: defaultOrder,
  };

  // 2. Flows defined in quiz.json
  if (QUIZ_DATA.flows) {
    for (const [id, f] of Object.entries(QUIZ_DATA.flows)) {
      flows[id] = {
        id,
        name: f.name ?? id,
        description: f.description,
        order: Array.isArray(f.order) ? f.order : defaultOrder,
      };
    }
  }

  // 3. Flows defined in quiz-flows.json (overrides or adds)
  if (FLOWS_DATA.flows) {
    for (const [id, f] of Object.entries(FLOWS_DATA.flows)) {
      flows[id] = {
        id,
        name: f.name ?? id,
        description: f.description,
        order: Array.isArray(f.order) ? f.order : defaultOrder,
      };
    }
  }

  return flows;
}

/** Get a specific flow by ID, with fallback to 'default'. */
export function getQuizFlow(flowId?: string | null): QuizFlow {
  const flows = getQuizFlows();
  if (flowId && flows[flowId]) {
    return flows[flowId];
  }
  return flows.default;
}

export function isAnalyticsFlowParam(flowId?: string | null): boolean {
  if (!flowId || flowId === "all" || flowId === TEST_ANALYTICS_FLOW) return true;
  return Boolean(getQuizFlows()[flowId]);
}

/** Concrete stored flow ids for an analytics filter. `null` means no flow filter. */
export function resolveStoredFlows(flowId?: string | null): string[] | null {
  if (!flowId || flowId === "all") return null;
  if (flowId === TEST_ANALYTICS_FLOW || isHistoricalTestFlow(flowId)) return [...TEST_SPLIT_FLOWS];
  return [flowId];
}

export function storedFlowCacheKey(flowId?: string | null): string {
  return resolveStoredFlows(flowId)?.slice().sort().join(",") ?? "";
}

export function flowMatchesFilter(storedFlow: string | null | undefined, flowId?: string | null): boolean {
  const allowed = resolveStoredFlows(flowId);
  if (!allowed) return true;
  return Boolean(storedFlow && allowed.includes(storedFlow));
}

export function analyticsFlowLabel(flowId: string, flows = getQuizFlows()): string {
  if (flowId === "all") return "Весь трафик";
  if (flowId === TEST_ANALYTICS_FLOW || isHistoricalTestFlow(flowId)) return "/test";
  if (flowId === "default") return "/test original";
  if (flowId === TEST_SPLIT_VARIANT) return "/test new";
  if (flowId === "quiz") return "/quiz";
  return flows[flowId]?.name ?? flowId;
}

function usesCombinedTestSteps(flowId?: string | null) {
  return !flowId || flowId === "all" || flowId === TEST_ANALYTICS_FLOW;
}

/** Build the list of funnel steps for a specific flow. */
export function getFlowSteps(flowId?: string | null): { id: string; label: string }[] {
  const combined = usesCombinedTestSteps(flowId);
  const mergeHistoricalQ2 = combined || flowId === "default";
  const flow = combined ? getQuizFlow("default") : getQuizFlow(flowId);
  const steps: { id: string; label: string }[] = [];
  const seen = new Set<string>();
  let questionNumber = 0;
  let mergedQ2 = false;

  for (const id of flow.order) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (KNOWN_QUESTION_IDS.has(id)) {
      questionNumber++;
      if (mergeHistoricalQ2 && (id === "q02" || id === "q02b")) {
        if (!mergedQ2) {
          mergedQ2 = true;
          if (KNOWN_QUESTION_IDS.has("q02")) {
            seen.add("q02");
            steps.push({ id: "q02", label: "Вопрос 2 · A: треугольники" });
          }
          if (KNOWN_QUESTION_IDS.has("q02b")) {
            seen.add("q02b");
            steps.push({ id: "q02b", label: "Вопрос 2 · B: круги" });
          }
        }
      } else {
        steps.push({ id, label: `Вопрос ${questionNumber}` });
      }
    } else {
      steps.push({ id, label: SCREEN_LABELS[id] ?? id });
    }
  }

  for (const id of AFTER_QUIZ_STEPS) {
    if (seen.has(id)) continue;
    seen.add(id);
    steps.push({ id, label: SCREEN_LABELS[id] ?? id });
  }

  return steps;
}
