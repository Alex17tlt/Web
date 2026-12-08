import "server-only";
import { Suspense } from "react";
import { db } from "@/db";
import { minorPerMajor } from "@/lib/format";
import { resolveDateBounds, toUsdCents, type ResolvedDateBounds } from "@/lib/funnel";
import { blendedAdRatios, readMetaCommerce, type PaymentTotals } from "@/lib/meta-commerce";
import {
  createMetaInsightsLoader,
  isMetaDateRangeValid,
  metaWeekRanges,
  META_FUNNELS,
  META_MAX_DAYS,
  readMetaScopes,
  type MetaDateRange,
} from "@/lib/meta-insights";

const loadMetaReport = createMetaInsightsLoader();
const countFormat = new Intl.NumberFormat("en");
const roasFormat = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFormatter = (currency: string) => new Intl.NumberFormat("en", { style: "currency", currency });
const usd = currencyFormatter("USD");
const numericCell = "whitespace-nowrap px-3 py-3 text-right tabular-nums";

const statusMessages = {
  "not-configured": "Meta Ads is not configured for this funnel yet.",
  "invalid-scope": "Check the Meta ad account and campaign scope for this funnel. Scopes must not overlap.",
  "invalid-range": `Choose a date range of up to ${META_MAX_DAYS} days to see Meta Ads results.`,
  unavailable: "Meta Ads data is unavailable right now. Check the account access and try again.",
};

const flowFor = { "/test": "default", "/quiz": "quiz" } as const;

async function MetaFunnelReport({ funnel, range, defaultRange }: {
  funnel: keyof typeof flowFor;
  range: MetaDateRange;
  defaultRange: boolean;
}) {
  const report = await loadMetaReport(readMetaScopes(process.env)[funnel], range);
  const meta = report.status === "ready" ? report : null;
  const weeks = meta?.weeks ?? metaWeekRanges(range);
  let payments: ReturnType<typeof readMetaCommerce> | null;
  try {
    payments = readMetaCommerce(db.$client, {
      range, weeks, timeZone: meta?.timeZone ?? "Etc/GMT-3", flow: flowFor[funnel], toUsdCents,
    });
  } catch {
    payments = null;
  }

  const headingId = `meta-ads-${funnel.slice(1)}`;
  const currency = meta ? currencyFormatter(meta.currency) : null;
  const money = (value: number | null) => value === null || !currency ? "—" : currency.format(value);
  const count = (value: number | undefined) => value === undefined ? "—" : countFormat.format(value);
  const reportRevenue = (cents: number | null | undefined) => cents == null ? "—" : usd.format(cents / 100);
  const roas = (value: number | null) => value === null ? "—" : `${roasFormat.format(value)}×`;
  const spendByWeek = new Map(meta?.weeks.map(({ from, spend }) => [from, spend]));
  const ratios = (spend: number | null, totals: PaymentTotals | null) => blendedAdRatios(
    spend,
    totals,
    spend !== null && meta ? toUsdCents(Math.round(spend * minorPerMajor(meta.currency)), meta.currency) : null,
  );
  const total = payments?.total ?? null;
  const { trialCpa, reportRoas } = ratios(meta?.spend ?? null, total);
  const stats = [
    ["Total Meta ad spend", money(meta?.spend ?? null)],
    ["Paid trials", count(total?.paidTrials)],
    ["Blended trial CPA", money(trialCpa)],
    ["Paid reports", count(total?.paidReports)],
    ["Report revenue (USD)", reportRevenue(total?.reportUsdCents)],
    ["Blended report ROAS", roas(reportRoas)],
  ];
  const hasActivity = (meta?.spend ?? 0) > 0 || (total?.paidTrials ?? 0) > 0 || (total?.paidReports ?? 0) > 0;
  const missingReportFx = total?.reportUsdCents === null || (meta != null && meta.spend > 0 && toUsdCents(0, meta.currency) === null);

  return (
    <div className="card space-y-4 p-4 sm:p-5">
      <div className="space-y-1">
        <h3 id={headingId} className="text-base font-extrabold text-ink">{funnel}</h3>
        <p className="text-sm text-muted">
          {defaultRange ? "Last 30 days: " : ""}{range.from} to {range.to} · {meta ? `${meta.timeZone} · Meta spend in ${meta.currency}` : "UTC+3 (database payments only)"}
        </p>
      </div>
      {report.status !== "ready" && <p className="text-sm text-muted">{statusMessages[report.status]}</p>}
      {!payments && <p className="text-sm text-muted">Database payment totals are unavailable right now.</p>}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-line bg-surface px-3 py-3 sm:px-4">
            <dt className="text-xs font-bold text-muted">{label}</dt>
            <dd className="mt-1 text-xl font-black tabular-nums text-ink sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      {missingReportFx && (
        <p className="text-sm text-muted">USD conversion is unavailable for some amounts. Affected report revenue or ROAS is shown as —.</p>
      )}
      {!hasActivity && payments && (
        <p className="text-sm text-muted">{meta ? "No ad spend or confirmed payments" : "No confirmed payments"} for these dates.</p>
      )}
      {hasActivity && (
        <div role="region" aria-labelledby={headingId} tabIndex={0} className="max-w-full overflow-x-auto rounded-xl border border-line focus-visible:outline-2 focus-visible:outline-offset-2">
          <table className="w-full min-w-[44rem] border-collapse text-sm">
            <caption className="sr-only">{funnel} weekly Meta spend and database-confirmed payments, most recent week first</caption>
            <thead className="bg-surface-2 text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-3 text-left">Week</th>
                <th scope="col" className="px-3 py-3 text-right">Meta spend</th>
                <th scope="col" className="px-3 py-3 text-right">Paid trials</th>
                <th scope="col" className="px-3 py-3 text-right">Blended trial CPA</th>
                <th scope="col" className="px-3 py-3 text-right">Paid reports</th>
                <th scope="col" className="px-3 py-3 text-right">Report revenue (USD)</th>
                <th scope="col" className="px-3 py-3 text-right">Blended report ROAS</th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {weeks.map((week) => {
                const spend = spendByWeek.get(week.from) ?? null;
                const paid = payments?.weekly.get(week.from) ?? null;
                const comparison = ratios(spend, paid);
                return (
                  <tr key={week.from} className="border-t border-line">
                    <th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-semibold tabular-nums">
                      {week.from}{week.from !== week.to && ` to ${week.to}`}
                      {week.partial && <span className="block text-xs font-normal text-muted">Partial week</span>}
                    </th>
                    <td className={numericCell}>{money(spend)}</td>
                    <td className={numericCell}>{count(paid?.paidTrials)}</td>
                    <td className={numericCell}>{money(comparison.trialCpa)}</td>
                    <td className={numericCell}>{count(paid?.paidReports)}</td>
                    <td className={numericCell}>{reportRevenue(paid?.reportUsdCents)}</td>
                    <td className={numericCell}>{roas(comparison.reportRoas)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function MetaAdsSection({ activeFlow, selectedCountry, dateBounds }: {
  activeFlow: string;
  selectedCountry: string | null;
  dateBounds: ResolvedDateBounds;
}) {
  const defaultRange = dateBounds.range === "all";
  const dates = defaultRange ? resolveDateBounds({ range: "30" }) : dateBounds;
  const range = { from: dates.fromKey, to: dates.toKey };
  const funnels = META_FUNNELS.filter((funnel) => activeFlow === "all" || activeFlow === flowFor[funnel]);
  const status = selectedCountry
    ? "Select All countries to see Meta Ads results. This section reports ad account and campaign totals."
    : !funnels.length
      ? "Meta Ads reporting is only available for /test and /quiz."
      : !isMetaDateRangeValid(range)
        ? statusMessages["invalid-range"]
        : null;
  return (
    <section aria-labelledby="meta-ads-heading" className="space-y-3">
      <h2 id="meta-ads-heading" className="text-lg font-extrabold text-ink">Meta Ads</h2>
      {status ? <p className="card p-4 text-sm text-muted">{status}</p> : (
        <>
          <p className="max-w-prose text-sm text-muted">
            Blended trial CPA is Meta spend divided by database-confirmed paid trials. Blended report ROAS is report revenue divided by Meta spend.
            Payments can come from any traffic source. Weeks use payment fulfillment dates, not the ads that led to those sales.
          </p>
          <p className="max-w-prose text-xs text-muted">
            Payments without a recognized funnel flow are excluded. Report revenue excludes recorded full refunds and disputes,
            but not partial refunds or fees. Paid trials are counted before refunds; renewals are not counted.
          </p>
          {funnels.map((funnel) => (
            <Suspense key={`${funnel}:${range.from}:${range.to}`} fallback={
              <div className="card p-4 text-sm text-muted" role="status">Loading Meta Ads for {funnel}…</div>
            }>
              <MetaFunnelReport funnel={funnel} range={range} defaultRange={defaultRange} />
            </Suspense>
          ))}
        </>
      )}
    </section>
  );
}
