"use server";

import { redirect } from "next/navigation";
import { analyticsSecretOk, grantFunnelAccess, hasFunnelAccess } from "@/lib/funnel-access";
import { dynamicsReport, getAvailableCountries, type DynamicsReport } from "@/lib/funnel";
import { isAnalyticsFlowParam } from "@/lib/quiz-flows";
import { analyticsKey, cachedAnalytics } from "@/lib/analytics-cache";

export async function unlockFunnel(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  if (!analyticsSecretOk(given)) redirect("/funnel?error=1");
  await grantFunnelAccess();
  redirect("/funnel");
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
