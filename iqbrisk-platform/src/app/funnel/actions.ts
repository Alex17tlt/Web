"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { analyticsSecretOk, grantFunnelAccess, hasFunnelAccess } from "@/lib/funnel-access";
import { setExperimentState } from "@/lib/experiments";
import { dynamicsReport, getAvailableCountries, type DynamicsReport } from "@/lib/funnel";
import { isAnalyticsFlowParam } from "@/lib/quiz-flows";
import { REGISTERED_EXPERIMENT_IDS } from "@/lib/test-flows";
import { analyticsKey, cachedAnalytics } from "@/lib/analytics-cache";

export async function unlockFunnel(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  if (!analyticsSecretOk(given)) redirect("/funnel?error=1");
  await grantFunnelAccess();
  redirect("/funnel");
}

const ExperimentUpdate = z.object({
  id: z.enum(REGISTERED_EXPERIMENT_IDS),
  mode: z.enum(["winner_a", "running_50", "winner_b"]),
});

/** Switches traffic allocation for any registered /test split experiment. Same password gate as /funnel. */
export async function updateSplitExperiment(input: {
  id: string;
  mode: "winner_a" | "running_50" | "winner_b";
}) {
  if (!(await hasFunnelAccess())) {
    return { ok: false as const, error: "Нет доступа" };
  }
  const parsed = ExperimentUpdate.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Неверные параметры эксперимента" };
  }

  const state =
    parsed.data.mode === "winner_a"
      ? setExperimentState({ id: parsed.data.id, status: "winner_a", trafficB: 0 })
      : parsed.data.mode === "winner_b"
        ? setExperimentState({ id: parsed.data.id, status: "winner_b", trafficB: 100 })
        : setExperimentState({ id: parsed.data.id, status: "running", trafficB: 50 });

  revalidatePath("/funnel");
  return {
    ok: true as const,
    state: {
      id: state.id,
      status: state.status,
      trafficB: state.trafficB,
      updatedAt: state.updatedAt ? state.updatedAt.toISOString() : null,
    },
  };
}

/** Per-day metrics for the dynamics views. Same password gate as the page itself. */
export async function loadDynamics(params: {
  from: string;
  to: string;
  flow: string;
  country: string;
}): Promise<DynamicsReport> {
  if (!(await hasFunnelAccess())) throw new Error("Not allowed");

  const flowId = params.flow !== "all" && isAnalyticsFlowParam(params.flow) ? params.flow : null;
  const country = params.country.toUpperCase();
  const validCountry = getAvailableCountries().some((c) => c.code.toUpperCase() === country) ? country : null;

  return cachedAnalytics(
    analyticsKey("dynamicsReport", params.from, params.to, flowId, validCountry),
    () => dynamicsReport({ from: params.from, to: params.to, flowId, country: validCountry }),
  );
}
