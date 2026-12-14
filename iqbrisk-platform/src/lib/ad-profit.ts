import "server-only";
import { minorPerMajor } from "@/lib/format";
import { toUsdCents } from "@/lib/funnel";
import { loadSharedMetaReport, readMetaScopes } from "@/lib/meta-insights";
import { profitUsdCents, profitWindow } from "@/lib/revenue-metrics";

export type ProfitResult = {
  usdCents: number | null;
  spendUsdCents: number | null;
  reason: string | null;
};

/** Selected-range revenue minus Meta spend for the same dates. */
export async function loadAdProfit(input: {
  revenueUsdCents: number;
  country: string;
  flow: string;
  fromKey: string;
  toKey: string;
  isAllTime: boolean;
}): Promise<ProfitResult> {
  const window = profitWindow(input);
  if (!window.ok) return { usdCents: null, spendUsdCents: null, reason: window.reason };
  const scopes = readMetaScopes(process.env);
  let spendUsdCents = 0;
  for (const funnel of window.funnels) {
    const report = await loadSharedMetaReport(scopes[funnel], { from: input.fromKey, to: input.toKey });
    if (report.status !== "ready") {
      return { usdCents: null, spendUsdCents: null, reason: "Meta ad spend is unavailable for this range." };
    }
    const cents = toUsdCents(Math.round(report.spend * minorPerMajor(report.currency)), report.currency);
    if (cents == null) {
      return { usdCents: null, spendUsdCents: null, reason: `No USD rate for Meta spend in ${report.currency}.` };
    }
    spendUsdCents += cents;
  }
  return {
    usdCents: profitUsdCents(input.revenueUsdCents, spendUsdCents),
    spendUsdCents,
    reason: null,
  };
}
