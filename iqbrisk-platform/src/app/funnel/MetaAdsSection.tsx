import "server-only";
import { Suspense } from "react";
import { resolveDateBounds, type ResolvedDateBounds } from "@/lib/funnel";
import {
  createMetaInsightsLoader,
  isMetaDateRangeValid,
  META_FUNNELS,
  META_MAX_DAYS,
  readMetaScopes,
  type MetaDateRange,
} from "@/lib/meta-insights";

const loadMetaReport = createMetaInsightsLoader();
const countFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const roasFormat = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFormatter = (currency: string) => new Intl.NumberFormat("en", { style: "currency", currency });
const numericCell = "whitespace-nowrap px-3 py-3 text-right tabular-nums";

const statusMessages = {
  "not-configured": "Meta Ads is not configured for this funnel yet.",
  "invalid-scope": "Check the Meta ad account and campaign scope for this funnel. Scopes must not overlap.",
  "invalid-range": `Choose a date range of up to ${META_MAX_DAYS} days to see Meta Ads results.`,
  unavailable: "Meta Ads data is unavailable right now. Check the account access and try again.",
};

async function MetaFunnelReport({ funnel, range, defaultRange }: {
  funnel: (typeof META_FUNNELS)[number];
  range: MetaDateRange;
  defaultRange: boolean;
}) {
  const report = await loadMetaReport(readMetaScopes(process.env)[funnel], range);
  const headingId = `meta-ads-${funnel.slice(1)}`;
  const heading = <h3 id={headingId} className="text-base font-extrabold text-ink">{funnel}</h3>;
  if (report.status !== "ready") {
    return (
      <div className="card space-y-2 p-4 sm:p-5">
        {heading}
        <p className="text-sm text-muted">{statusMessages[report.status]}</p>
      </div>
    );
  }

  const currency = currencyFormatter(report.currency);
  const money = (value: number | null) => value === null ? "—" : currency.format(value);
  const count = (value: number | null) => value === null ? "—" : countFormat.format(value);
  const roas = (value: number | null) => value === null ? "—" : `${roasFormat.format(value)}×`;
  const stats = [
    ["Total ad spend", money(report.total.spend)],
    ["Report purchase CPA", money(report.total.cpa)],
    ["Report purchase ROAS", roas(report.total.roas)],
  ];
  const hasMissingValues = report.total.purchaseValue === null || report.total.purchases === null;

  return (
    <div className="card space-y-4 p-4 sm:p-5">
      <div className="space-y-1">
        {heading}
        <p className="text-sm text-muted">
          {defaultRange ? "Last 30 days: " : ""}{range.from} to {range.to} · {report.currency} · {report.timeZone}
        </p>
      </div>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-line bg-surface px-3 py-3 sm:px-4">
            <dt className="text-xs font-bold text-muted">{label}</dt>
            <dd className="mt-1 text-xl font-black tabular-nums text-ink sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      {hasMissingValues && (
        <p className="text-sm text-muted">Meta did not return a count or value for some report purchases. Totals that depend on it are shown as —.</p>
      )}
      {!report.hasActivity ? (
        <p className="text-sm text-muted">No ad spend or attributed report purchases for these dates.</p>
      ) : (
        <div role="region" aria-labelledby={headingId} tabIndex={0} className="max-w-full overflow-x-auto rounded-xl border border-line focus-visible:outline-2 focus-visible:outline-offset-2">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <caption className="sr-only">{funnel} weekly Meta performance by ad impression date, most recent week first</caption>
            <thead className="bg-surface-2 text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-3 text-left">Impression week</th>
                <th scope="col" className="px-3 py-3 text-right">Spend</th>
                <th scope="col" className="px-3 py-3 text-right">Report purchases</th>
                <th scope="col" className="px-3 py-3 text-right">Report purchase value</th>
                <th scope="col" className="px-3 py-3 text-right">CPA</th>
                <th scope="col" className="px-3 py-3 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {report.weeks.map((week) => (
                <tr key={week.from} className="border-t border-line">
                  <th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-semibold tabular-nums">
                    {week.from}{week.from !== week.to && ` to ${week.to}`}
                    {week.partial && <span className="block text-xs font-normal text-muted">Partial week</span>}
                  </th>
                  <td className={numericCell}>{money(week.spend)}</td>
                  <td className={numericCell}>{count(week.purchases)}</td>
                  <td className={numericCell}>{money(week.purchaseValue)}</td>
                  <td className={numericCell}>{money(week.cpa)}</td>
                  <td className={numericCell}>{roas(week.roas)}</td>
                </tr>
              ))}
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
  const funnels = META_FUNNELS.filter((funnel) => activeFlow === "all" || activeFlow === (funnel === "/test" ? "default" : "quiz"));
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
            Purchases and their value are credited to the week the ad was shown (Monday–Sunday), using each ad set’s attribution settings.
            Recent weeks can still change. CPA is spend per report purchase; ROAS is attributed report purchase value divided by spend.
            Paid trials, renewals, and sales not attributed by Meta are not included.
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
