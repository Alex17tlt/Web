/** Combined /test analytics filter: current quiz, historical Q2/halfway ids, and the active offer split. */
export const TEST_ANALYTICS_FLOW = "test";
export const TEST_ORIGINAL_VARIANT = "default";
export const TEST_SPLIT_VARIANT = "offer_b";
export const TEST_HORIZON_VARIANT = "horizon";
export const TEST_CIRCLES_VARIANT = "circles";
export const TEST_RETIRED_VARIANT = "triangles";
export const TEST_HISTORICAL_FLOWS = [
  TEST_CIRCLES_VARIANT,
  TEST_RETIRED_VARIANT,
  TEST_HORIZON_VARIANT,
] as const;
export const TEST_SPLIT_FLOWS = [
  TEST_ORIGINAL_VARIANT,
  TEST_SPLIT_VARIANT,
  TEST_HORIZON_VARIANT,
  TEST_CIRCLES_VARIANT,
  TEST_RETIRED_VARIANT,
] as const;

export type ExperimentStatus = "running" | "winner_a" | "winner_b";

export type ExperimentState = {
  id: string;
  variantA: string;
  variantB: string;
  /** Percentage of new traffic routed to variantB when status is "running" (0–100). */
  trafficB: number;
  status: ExperimentStatus;
  updatedAt: Date | null;
};

/** Currently active /test split experiment managed from /funnel. */
export const ACTIVE_TEST_EXPERIMENT = {
  id: "test_offer_v1",
  variantA: TEST_ORIGINAL_VARIANT,
  variantB: TEST_SPLIT_VARIANT,
  labelA: "A · original",
  labelB: "B · new",
  defaultTrafficB: 50,
} as const;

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
