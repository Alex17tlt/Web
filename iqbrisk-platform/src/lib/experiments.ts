import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { experiments } from "@/db/schema";
import {
  ACTIVE_TEST_EXPERIMENT,
  getExperimentConfig,
  normalizeExperimentTraffic,
  type ExperimentState,
  type ExperimentStatus,
} from "./test-flows";

function defaultExperiment(id: string): ExperimentState {
  const cfg = getExperimentConfig(id);
  return {
    id,
    variantA: cfg.variantA,
    variantB: cfg.variantB,
    trafficB: cfg.defaultTrafficB,
    status: "running",
    updatedAt: null,
  };
}

/** Returns persisted experiment state, or the default 50/50 running state before any admin change. */
export function getExperiment(id: string = ACTIVE_TEST_EXPERIMENT.id): ExperimentState {
  const row = db.select().from(experiments).where(eq(experiments.id, id)).get();
  if (!row) return defaultExperiment(id);
  const status: ExperimentStatus =
    row.status === "winner_a" || row.status === "winner_b" ? row.status : "running";
  return {
    id: row.id,
    variantA: row.variantA,
    variantB: row.variantB,
    trafficB: normalizeExperimentTraffic(status, row.trafficB),
    status,
    updatedAt: row.updatedAt ?? null,
  };
}

export function setExperimentState(input: {
  id?: string;
  status: ExperimentStatus;
  trafficB?: number;
}): ExperimentState {
  const id = input.id ?? ACTIVE_TEST_EXPERIMENT.id;
  const cfg = getExperimentConfig(id);
  const trafficB = normalizeExperimentTraffic(input.status, input.trafficB);
  const updatedAt = new Date();
  const variantA = cfg.variantA;
  const variantB = cfg.variantB;

  db.insert(experiments)
    .values({
      id,
      variantA,
      variantB,
      trafficB,
      status: input.status,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: experiments.id,
      set: {
        variantA,
        variantB,
        trafficB,
        status: input.status,
        updatedAt,
      },
    })
    .run();

  return { id, variantA, variantB, trafficB, status: input.status, updatedAt };
}
