/**
 * Single source of truth for the active `/test` A/B split experiment.
 *
 * HOW TO START A NEW `/test` SPLIT TEST (usually only 3 files to touch):
 *  0. First, promote the PREVIOUS experiment's winner in `public/test/index.html` (and/or
 *     `content/quiz-flows.json` if it changed step order): if B won, remove its `st.flow === '<old_b>'`
 *     guards and delete the losing A branch BEFORE replacing `TEST_SPLIT_VARIANT`. Moving an
 *     unpromoted winner into `TEST_HISTORICAL_FLOWS` silently reverts all new traffic to the loser.
 *  1. Add the new flow key (same `order` as `default`, or a new order) to `content/quiz-flows.json`.
 *  2. Here in `src/lib/test-flows.ts`:
 *       - Move the previous `TEST_SPLIT_VARIANT` into `TEST_HISTORICAL_FLOWS`.
 *       - Set `TEST_SPLIT_VARIANT` to the new flow key.
 *       - Update `ACTIVE_TEST_EXPERIMENT` (`id`, `placement`, titles, `fromStep`, `toStep`, copy).
 *     Analytics (`FlowComparisonTable`, left–right `SplitComparisonCard`, side-by-side
 *     "Финальные шаги" when `placement: "post_quiz"`, `meta-commerce.ts`, and winner toggle)
 *     update automatically from this object.
 *  3. Implement the variant screen branch in `public/test/index.html` (`st.flow === '<new_key>'`),
 *     add English strings in `public/test/i18n/en.json`, and run `scripts/translate-locales.mjs`.
 */

export const TEST_ANALYTICS_FLOW = "test";
export const TEST_ORIGINAL_VARIANT = "default";
export const TEST_SPLIT_VARIANT = "offer_b";
export const TEST_HORIZON_VARIANT = "horizon";
export const TEST_CIRCLES_VARIANT = "circles";
export const TEST_RETIRED_VARIANT = "triangles";

/** Retired `/test` variants kept for historical analytics and in-flight sessions. */
export const TEST_HISTORICAL_FLOWS = [
  TEST_CIRCLES_VARIANT,
  TEST_RETIRED_VARIANT,
  TEST_HORIZON_VARIANT,
] as const;

export const TEST_SPLIT_FLOWS = [
  TEST_ORIGINAL_VARIANT,
  TEST_SPLIT_VARIANT,
  ...TEST_HISTORICAL_FLOWS,
] as const;

export type ExperimentStatus = "running" | "winner_a" | "winner_b";

/** Where the left–right A/B card renders on `/funnel`. */
export type SplitPlacement = "half" | "post_quiz";

export type ExperimentState = {
  id: string;
  variantA: string;
  variantB: string;
  /** Percentage of new traffic routed to variantB when status is "running" (0–100). */
  trafficB: number;
  status: ExperimentStatus;
  updatedAt: Date | null;
};

/** Currently active `/test` split experiment managed from `/funnel`. */
export const ACTIVE_TEST_EXPERIMENT = {
  id: "test_offer_v1",
  variantA: TEST_ORIGINAL_VARIANT,
  variantB: TEST_SPLIT_VARIANT,
  labelA: "A · original",
  labelB: "B · new",
  defaultTrafficB: 50,
  placement: "post_quiz" as SplitPlacement,
  fromStep: "offer",
  toStep: "trial",
  minSample: 30,
  title: "Сплит-тест /test: оффер → триал",
  titleShort: "Сплит-тест оффер → триал",
  metricLabel: "купили триал",
  summary:
    "Только трафик /test (отдельный поток /quiz не участвует и не затрагивается при выборе победителя). A — текущий экран оффера (#offer). B — новый экран оффера (Direction B). Посетитель остаётся в своём варианте при повторных заходах.",
  descA: "Оффер: текущий экран (#offer)",
  descB: "Оффер: новый экран (Direction B)",
} as const;

export type StepExperimentConfig = {
  id: string;
  slotStep: string;
  variantA: string;
  variantB: string;
  labelA: string;
  labelB: string;
  defaultTrafficB: number;
  fromStep: string;
  toStep: string;
  minSample: number;
  title: string;
  titleShort: string;
  metricLabel: string;
  scopeNote: string;
  ariaLabel: string;
};

/**
 * Parallel step-level split test for Q3 (pencils question, `q18`).
 * Runs independently of `st.flow` so `test_offer_v1` stays unsplit into a 4-way matrix.
 * Stays inactive (100% `q18`) until `q18b` exists in `content/quiz.json`.
 */
export const STEP_Q18_EXPERIMENT = {
  id: "test_q18_v1",
  slotStep: "q18",
  variantA: "q18",
  variantB: "q18b",
  labelA: "A · q18",
  labelB: "B · q18b",
  defaultTrafficB: 50,
  fromStep: "q18",
  toStep: "q04",
  minSample: 30,
  title: "Сплит-тест Q3 (q18 vs q18b) → вопрос 4",
  titleShort: "Q3 · q18 vs q18b → q04",
  metricLabel: "дошли до вопроса 4",
  scopeNote: "Только трафик /test (без /quiz). Независимо от сплита оффера.",
  ariaLabel: "Управление сплит-тестом Q3 (q18 vs q18b)",
} as const satisfies StepExperimentConfig;

export const TEST_STEP_EXPERIMENTS = [STEP_Q18_EXPERIMENT] as const;

/** Maps a step-experiment variant question ID back to the base slot in `quiz-flows.json`. */
export const STEP_EXPERIMENT_SLOTS: Record<string, string> = Object.fromEntries(
  TEST_STEP_EXPERIMENTS.map((exp) => [exp.variantB, exp.slotStep]),
);

export type RegisteredExperimentConfig = {
  id: string;
  variantA: string;
  variantB: string;
  defaultTrafficB: number;
};

export const REGISTERED_EXPERIMENT_IDS = [
  ACTIVE_TEST_EXPERIMENT.id,
  STEP_Q18_EXPERIMENT.id,
] as const;

/** Returns config for the active flow experiment or any registered step-level experiment. */
export function getExperimentConfig(id: string): RegisteredExperimentConfig {
  const stepExp = TEST_STEP_EXPERIMENTS.find((exp) => exp.id === id);
  if (stepExp) return stepExp;
  return ACTIVE_TEST_EXPERIMENT;
}

/**
 * Pure session-level aggregation for step-level A/B tests (e.g. `q18` vs `q18b` → `q04`).
 * Excludes sessions that recorded both variants (crossovers) and ignores sessions outside `allowedFlows`.
 */
export function computeStepSplitConversion(
  sessions: Iterable<{ flows: Set<string>; steps: Set<string> }>,
  opts: {
    variantA: string;
    variantB: string;
    labelA: string;
    labelB: string;
    toStep: string;
    allowedFlows?: readonly string[];
  },
) {
  const a = { reachedFrom: 0, reachedTo: 0 };
  const b = { reachedFrom: 0, reachedTo: 0 };
  let excludedCrossovers = 0;
  const allowed = opts.allowedFlows ? new Set(opts.allowedFlows) : null;

  for (const session of sessions) {
    if (allowed) {
      let inAllowed = false;
      for (const f of session.flows) {
        if (allowed.has(f)) {
          inAllowed = true;
          break;
        }
      }
      if (!inAllowed) continue;
    }
    const sawA = session.steps.has(opts.variantA);
    const sawB = session.steps.has(opts.variantB);
    if (sawA && sawB) {
      excludedCrossovers++;
      continue;
    }
    if (sawA) {
      a.reachedFrom++;
      if (session.steps.has(opts.toStep)) a.reachedTo++;
    } else if (sawB) {
      b.reachedFrom++;
      if (session.steps.has(opts.toStep)) b.reachedTo++;
    }
  }

  const pct = (part: number, total: number) =>
    total > 0 ? Math.round((part / total) * 1000) / 10 : null;

  return {
    rows: [
      {
        flowId: opts.variantA,
        label: opts.labelA,
        reachedFrom: a.reachedFrom,
        reachedTo: a.reachedTo,
        conversion: pct(a.reachedTo, a.reachedFrom),
      },
      {
        flowId: opts.variantB,
        label: opts.labelB,
        reachedFrom: b.reachedFrom,
        reachedTo: b.reachedTo,
        conversion: pct(b.reachedTo, b.reachedFrom),
      },
    ],
    excludedCrossovers,
  };
}

export type ExperimentTableConfig = {
  isOfferTest: boolean;
  /** Step used as the primary conversion denominator, or `null` to use first-step visitors. */
  denominatorStep: string | null;
  showOfferColumn: boolean;
  conversionLabel: string;
  clickRateLabel: string | null;
  revenuePerLabel: string;
};

/**
 * Derives `FlowComparisonTable` denominator and column settings from the active experiment:
 * post-quiz/offer tests divide by `fromStep` (e.g. `offer`), while question tests divide by `visitors`.
 */
export function experimentTableConfig(
  exp: { placement: SplitPlacement; fromStep: string } = ACTIVE_TEST_EXPERIMENT,
): ExperimentTableConfig {
  const isOfferTest = exp.placement === "post_quiz";
  if (isOfferTest) {
    return {
      isOfferTest: true,
      denominatorStep: exp.fromStep,
      showOfferColumn: true,
      conversionLabel: "Конверсия (оффер → триал)",
      clickRateLabel: "Оффер → клик",
      revenuePerLabel: "Выручка / оффер",
    };
  }
  return {
    isOfferTest: false,
    denominatorStep: null,
    showOfferColumn: false,
    conversionLabel: "Конверсия",
    clickRateLabel: null,
    revenuePerLabel: "Выручка / визит",
  };
}

export function isTestStoredFlow(flowId?: string | null): boolean {
  return Boolean(flowId && (TEST_SPLIT_FLOWS as readonly string[]).includes(flowId));
}

export function isHistoricalTestFlow(flowId?: string | null): boolean {
  return Boolean(flowId && (TEST_HISTORICAL_FLOWS as readonly string[]).includes(flowId));
}

export function normalizeExperimentTraffic(status: ExperimentStatus, trafficB?: number): number {
  if (status === "winner_a") return 0;
  if (status === "winner_b") return 100;
  if (typeof trafficB !== "number" || !Number.isFinite(trafficB)) {
    return ACTIVE_TEST_EXPERIMENT.defaultTrafficB;
  }
  return Math.max(0, Math.min(100, Math.round(trafficB)));
}

/**
 * Picks the flow for a new visit (no explicit URL override and not mid-quiz).
 * When a winner is declared, stale `savedFlow` values are overridden so all new
 * visits immediately land on the winner.
 */
export function resolveExperimentFlow(
  experiment: Pick<ExperimentState, "variantA" | "variantB" | "trafficB" | "status">,
  options: { savedFlow?: string | null; random?: number } = {},
): string {
  if (experiment.status === "winner_a") return experiment.variantA;
  if (experiment.status === "winner_b") return experiment.variantB;

  const trafficB = normalizeExperimentTraffic(experiment.status, experiment.trafficB);
  if (trafficB <= 0) return experiment.variantA;
  if (trafficB >= 100) return experiment.variantB;

  if (options.savedFlow === experiment.variantA || options.savedFlow === experiment.variantB) {
    return options.savedFlow;
  }

  const r = options.random ?? Math.random();
  return r * 100 < trafficB ? experiment.variantB : experiment.variantA;
}
