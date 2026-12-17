import { Suspense, type ReactNode } from "react";
import { unlockFunnel } from "./actions";
import { hasFunnelAccess } from "@/lib/funnel-access";
import { formatMoney } from "@/lib/format";
import {
  cardCheckoutReport,
  checkoutFormReport,
  countryDiagnosticsReport,
  funnelComparisonReport,
  funnelReport,
  getAvailableCountries,
  macroFunnelReport,
  paymentMethodReport,
  payFailuresReport,
  payOutcomeReport,
  renewalForecastReport,
  resolveDateBounds,
  revenueReport,
  trialRenewalReport,
  type CardCheckoutReport,
  type CheckoutFormReport,
  type CountryDiagnostics,
  type CountryMetricRow,
  type FailuresReport,
  type FunnelRange,
  type FlowComparisonRow,
  type FunnelRow,
  type PaymentMethodGroup,
  type PayOutcomeReport,
  type RevenueReport,
} from "@/lib/funnel";
import { formatChargedPrices, type RenewalForecast, type TrialRenewalCohort } from "@/lib/revenue-metrics";
import { getQuizFlows, AFTER_QUIZ_STEPS } from "@/lib/quiz-flows";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DateRangeFilter } from "./DateRangeFilter";
import { CountryPicker } from "./CountryPicker";
import { MetaAdsSection } from "./MetaAdsSection";
import { MembersSection } from "./MembersSection";
import { membersDynamics, membersReport } from "@/lib/members-report";
import { MetricCard, ProfitCard, ProfitFallback, StripeBalanceFallback, StripeBalanceSection } from "./RevenueExtras";
import { DynamicsCards, type DynamicsCard } from "./dynamics/DynamicsCards";
import { sliceView } from "./dynamics/metrics";

type DynamicsCtx = { from: string; to: string; flow: string; country: string; previewFrom: string; previewTo: string };

/** Share of the comparison step. Always shows two decimals (47.32%, 0.4%, 0.09%). */
function continuedLabel(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value > 0 && value < 0.005) return "<0.01%";
  return `${(Math.round(value * 100) / 100).toFixed(2)}%`;
}

function StepRows({ rows, showDrop = true }: { rows: FunnelRow[]; showDrop?: boolean }) {
  return rows.map((row) => {
    const reach = row.continued === null ? 0 : Math.min(row.continued, 100);
    const hasLeak = showDrop && row.dropFromPrev !== null && row.dropFromPrev !== undefined && row.dropFromPrev >= 15;
    return (
      <tr key={row.id} className="border-t border-line transition-colors hover:bg-surface-2/40">
        <td className="px-3 py-1.5">
          <div className="relative min-h-8 overflow-hidden rounded-lg bg-surface-2">
            <div
              className="absolute inset-y-0 left-0 bg-brand/20"
              style={{ width: `${reach}%`, minWidth: row.people > 0 && reach < 100 ? 2 : undefined }}
              aria-hidden
            />
            <div className="relative flex min-h-8 items-center justify-between px-3">
              <span className="font-medium text-ink">{row.label}</span>
              {hasLeak && (
                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                  Drop -{row.dropFromPrev}%
                </span>
              )}
            </div>
          </div>
        </td>
        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-ink">{row.people.toLocaleString()}</td>
        <td className="px-4 py-2.5 text-right tabular-nums font-medium text-muted">{continuedLabel(row.continued)}</td>
        {showDrop && (
          <td className="px-4 py-2.5 text-right tabular-nums">
            {row.dropFromPrev !== null && row.dropFromPrev !== undefined ? (
              <span className={row.dropFromPrev >= 15 ? "font-bold text-rose-600" : row.dropFromPrev > 0 ? "text-muted" : "text-emerald-600"}>
                {row.dropFromPrev > 0 ? `-${row.dropFromPrev}%` : "0%"}
              </span>
            ) : (
              <span className="text-muted">—</span>
            )}
          </td>
        )}
      </tr>
    );
  });
}

function CheckoutForm({ report }: { report: CheckoutFormReport }) {
  const maxBucketCount = Math.max(1, ...report.buckets.map((b) => b.people));
  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Checkout Form Dwell Time</h2>
          <p className="mt-0.5 text-xs text-muted">
            How long customers keep the Stripe payment modal open before completing or abandoning.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-brand/10 px-4 py-2 text-brand">
          <div className="text-[11px] font-bold uppercase tracking-wider text-brand/80">Median Dwell</div>
          <div className="text-xl font-black">{report.median}</div>
        </div>
      </div>

      <div className="mt-5 space-y-3.5">
        {report.buckets.map((b) => {
          const barWidth = maxBucketCount > 0 ? (b.people / maxBucketCount) * 100 : 0;
          return (
            <div key={b.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">{b.label}</span>
                <span className="tabular-nums font-medium text-muted">
                  <strong className="text-ink">{b.people.toLocaleString()}</strong> people ({continuedLabel(b.continued)} share)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2 transition-all duration-300"
                  style={{ width: `${Math.max(b.people > 0 ? 2 : 0, barWidth)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const OUTCOME_ICONS: Record<string, string> = {
  paid: "✅",
  declined: "🏦",
  blocked: "✏️",
  unsettled: "⏳",
  error: "⚠️",
  threeds: "🔐",
  nosignal: "❓",
};

const OUTCOME_BADGE_COLORS: Record<string, string> = {
  declined: "bg-rose-500/10 text-rose-600",
  blocked: "bg-amber-500/10 text-amber-700",
  unsettled: "bg-sky-500/10 text-sky-600",
  error: "bg-orange-500/10 text-orange-600",
  threeds: "bg-violet-500/10 text-violet-600",
  nosignal: "bg-surface-3 text-muted",
};

/** One plain sentence under the buckets, built from whichever non-paid bucket is largest. */
function outcomeSummary(report: PayOutcomeReport) {
  const { clicked, paid, outcomes } = report;
  if (clicked === 0) return null;
  const rest = clicked - paid;
  if (rest === 0) return <><strong>All {clicked} paid.</strong> Nothing fell out after the Pay button.</>;

  const worst = outcomes
    .filter((o) => o.id !== "paid" && o.people > 0)
    .sort((a, b) => b.people - a.people)[0];

  const tail: Record<string, string> = {
    declined: "that is a card or issuer problem, not a pricing one.",
    blocked: "they were stopped by the card form before Stripe was called.",
    unsettled: "Stripe reported success but settlement never arrived — check webhook delivery.",
    error: "Stripe could not complete the charge — check the load errors below.",
    threeds: "they were shown a 3D Secure challenge and never finished it.",
    nosignal: "most likely they closed the tab before the bank confirmed.",
  };

  return (
    <>
      <strong>{paid} of {clicked} paid.</strong>{" "}
      {worst.id === "nosignal"
        ? `The other ${rest} left no trace after pressing Pay — ${tail.nosignal}`
        : `Most of the rest were ${worst.label.toLowerCase()} (${worst.people}) — ${tail[worst.id]}`}
    </>
  );
}

function PayOutcomePanel({ report }: { report: PayOutcomeReport }) {
  if (report.clicked === 0) return null;
  const maxPeople = Math.max(1, ...report.outcomes.map((o) => o.people));

  return (
    <div className="rounded-2xl border border-line bg-surface-2/20 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <div>
          <span className="eyebrow text-brand">After the Pay button</span>
          <h3 className="mt-1 text-sm font-extrabold text-ink">What happened after &ldquo;Pay&rdquo;</h3>
          <p className="mt-0.5 text-xs text-muted">Everyone who pressed Pay, sorted by what came next. Each visitor counts once.</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black tracking-tight text-ink tabular-nums">{report.clicked.toLocaleString()}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">clicked Pay</div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {report.outcomes.map((o) => {
          const isPaid = o.id === "paid";
          const bar = (o.people / maxPeople) * 100;
          return (
            <div key={o.id} className="grid grid-cols-[22px_1fr_auto] items-center gap-x-3">
              <span className="text-base leading-none" aria-hidden>{OUTCOME_ICONS[o.id]}</span>
              <span className="text-[13px] font-semibold text-ink">
                {o.label}
                {o.topCode && o.people > 0 && (
                  <small className="mt-0.5 block text-[11px] font-normal text-muted">{o.topCode}</small>
                )}
              </span>
              <span className="min-w-[3.2rem] text-right text-[13px] font-bold tabular-nums text-ink">
                {o.people.toLocaleString()} <span className="font-normal text-muted">{continuedLabel(o.rate)}</span>
              </span>
              <div className="col-span-2 col-start-2 -mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={`h-full rounded-full ${isPaid ? "bg-accent" : o.people === 0 ? "bg-surface-3" : "bg-gradient-to-r from-brand to-brand-2"}`}
                  style={{ width: `${bar}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 border-t border-line pt-3 text-[12.5px] leading-relaxed text-muted">{outcomeSummary(report)}</p>
    </div>
  );
}

const METHOD_LABELS: Record<string, string> = { card: "Card", apple: "Apple Pay", google: "Google Pay", wallet: "Wallet" };

const OUTCOME_LABELS: Record<string, string> = {
  declined: "Declined",
  blocked: "Form block",
  unsettled: "Never settled",
  error: "Payment error",
  threeds: "3DS abandoned",
  nosignal: "No signal",
};

const utcTime = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

/** One row per visitor who pressed Pay and never paid: what they used, what broke, and the full step trail. */
function PayFailuresPanel({ failures, clicked }: { failures: FailuresReport; clicked: number }) {
  if (clicked === 0) return null;
  if (failures.total === 0) {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center">
        <p className="text-xs font-semibold text-emerald-700">All {clicked} pay-clickers paid. No failures to dissect.</p>
      </div>
    );
  }

  return (
    <details className="group rounded-2xl border border-line bg-surface-2/20">
      <summary className="flex cursor-pointer select-none flex-wrap items-baseline justify-between gap-3 p-5 transition hover:bg-surface-2/40">
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted transition-transform group-open:rotate-90">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </div>
          <div>
            <span className="eyebrow text-rose-600">Failure Autopsy</span>
            <h3 className="mt-1 text-sm font-extrabold text-ink">Who pressed Pay and did not pay</h3>
            <p className="mt-0.5 text-xs text-muted">
              Every non-paying pay-clicker with method, outcome and the exact error trail, newest first.
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black tracking-tight text-rose-600 tabular-nums">{failures.total.toLocaleString()}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">failed pay attempts</div>
        </div>
      </summary>

      <div className="border-t border-line p-5 pt-3">
        <div className="space-y-2">
          {failures.rows.map((row) => (
            <div key={row.sessionId} className="rounded-xl border border-line/60 bg-surface-2/30 p-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <span className="font-bold tabular-nums text-ink">{utcTime(row.clickedAt)}</span>
                <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-muted" title={row.sessionId}>
                  …{row.sessionId.slice(-8)}
                </span>
                <span className="font-medium text-muted">{METHOD_LABELS[row.method] ?? row.method}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${OUTCOME_BADGE_COLORS[row.outcome] ?? "bg-surface-3 text-muted"}`}>
                  {OUTCOME_LABELS[row.outcome] ?? row.outcome}
                </span>
                {row.code && <span className="font-semibold text-ink">{row.code}</span>}
                <details className="w-full sm:w-auto sm:ml-auto pt-1 sm:pt-0">
                  <summary className="cursor-pointer select-none text-[11px] font-bold uppercase tracking-wider text-muted hover:text-ink">
                    {row.steps.length} pay steps
                  </summary>
                  <ol className="mt-2.5 space-y-2 border-t border-line/40 pt-2.5">
                    {row.steps.map((s, i) => (
                      <li key={`${s.step}-${i}`} className="flex items-center gap-2 sm:gap-3">
                        <span className="flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-[10px] sm:text-[11px] font-black text-brand">
                          {i + 1}
                        </span>
                        <span className="font-mono text-xs sm:text-[13px] font-semibold text-ink min-w-0 truncate sm:overflow-visible" title={s.step}>
                          {s.step}
                        </span>
                        <span className="ml-auto text-[10px] sm:text-[11px] tabular-nums text-muted shrink-0">{utcTime(s.at).slice(11)}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              </div>
            </div>
          ))}
        </div>

        {failures.shown < failures.total && (
          <p className="mt-3 border-t border-line pt-3 text-[11px] text-muted">
            Showing {failures.shown} of {failures.total} non-paid pay-clickers (most recent first).
          </p>
        )}
      </div>
    </details>
  );
}

function CardCheckoutDiagnostics({
  report,
  outcomes,
  failures,
}: {
  report: CardCheckoutReport;
  outcomes: PayOutcomeReport;
  failures: FailuresReport;
}) {
  const readyStep = report.steps.find((s) => s.id === "ready");
  const submitStep = report.steps.find((s) => s.id === "submit");
  const paidStep = report.steps.find((s) => s.id === "paid");

  const summaryKpis = [
    {
      label: "Card Openers",
      value: report.openedCard.toLocaleString(),
      sub: "Stripe form opened",
      color: "text-ink",
    },
    {
      label: "Form Loaded",
      value: readyStep ? readyStep.people.toLocaleString() : "—",
      sub: readyStep ? `${continuedLabel(readyStep.overallRate)} reach` : "Awaiting data",
      color: "text-ink",
    },
    {
      label: "Submit Clicks",
      value: submitStep ? submitStep.people.toLocaleString() : "—",
      sub: submitStep ? `${continuedLabel(submitStep.overallRate)} reach` : "Awaiting data",
      color: "text-brand",
    },
    {
      label: "Card Conversion",
      value: paidStep ? paidStep.people.toLocaleString() : "—",
      sub: paidStep ? `${continuedLabel(paidStep.overallRate)} converted` : "Awaiting data",
      color: "text-emerald-600",
    },
  ];

  return (
    <div className="card p-4 sm:p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-brand">Deep Dive</span>
            {report.isAwaitingData ? (
              <span className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                Telemetry Initialized
              </span>
            ) : (
              <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                Synced Cohort Active
              </span>
            )}
            {report.legacyExcluded > 0 && (
              <span className="rounded bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted" title="Sessions before telemetry rollout lacked loading/interaction tracking and are excluded to keep rates accurate">
                {report.legacyExcluded} older visits excluded
              </span>
            )}
            {report.loadErrors > 0 && (
              <span className="rounded bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                {report.loadErrors} Stripe Load {report.loadErrors === 1 ? "Error" : "Errors"}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-xl font-extrabold text-ink">Card Checkout Micro-Funnel & Abandonment</h2>
          <p className="mt-0.5 text-xs text-muted max-w-2xl">
            Step-by-step breakdown inside the card payment form to pinpoint exactly where users hesitate, struggle with inputs, or refuse to pay.
          </p>
        </div>
      </div>

      {report.isAwaitingData ? (
        <div className="rounded-2xl border border-brand/20 bg-brand/5 p-8 text-center space-y-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-base font-extrabold text-ink">Card Telemetry Initialized & Synchronized</h3>
          <p className="text-xs text-muted max-w-lg mx-auto leading-relaxed">
            The new card lifecycle tracking is active. To prevent inaccurate drop-off percentages, {report.legacyExcluded > 0 ? `${report.legacyExcluded} older checkout sessions from before the update are excluded` : "older sessions from before the update are excluded"} because they did not record form loading or input states.
          </p>
          <p className="text-xs font-semibold text-brand">
            As soon as fresh visitors open the card form on the new build, full synchronized micro-funnel stats will display here in real-time.
          </p>
        </div>
      ) : (
        <>
          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {summaryKpis.map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-line bg-surface-2/30 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{kpi.label}</div>
                <div className={`mt-1 text-2xl font-black tracking-tight ${kpi.color}`}>{kpi.value}</div>
                <div className="mt-0.5 text-[11px] text-muted">{kpi.sub}</div>
              </div>
            ))}
          </div>

          <PayOutcomePanel report={outcomes} />

          <PayFailuresPanel failures={failures} clicked={outcomes.clicked} />

          {/* Automated Diagnostic Takeaway Banner */}
          {report.biggestDrop && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-800">
                <svg className="h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Primary Abandonment Leak: -{report.biggestDrop.dropPercent}% drop between {report.biggestDrop.fromStep} and {report.biggestDrop.toStep}</span>
              </div>
              <p className="mt-1 text-muted pl-6">{report.biggestDrop.insight}</p>
            </div>
          )}

          {report.accordionWithoutForm > 0 && (
            <div className="rounded-2xl border border-line bg-surface-2/40 p-4 text-xs text-muted">
              {report.accordionWithoutForm === 1 ? "1 visitor" : `${report.accordionWithoutForm} visitors`} expanded the card row before checkout had a Stripe session. Those visits stay out of the 7 steps: the fields on screen were placeholders, and a Pay tap there is left out of Clicked Pay. Stripe recorded no load error because the element was never created.
            </div>
          )}

          {/* Spacious Horizontal Micro-Funnel Pipeline */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">Micro-Funnel Progression</div>
            <div className="space-y-2.5">
              {report.steps.map((st, i) => {
                const reach = st.overallRate === null ? 0 : Math.min(st.overallRate, 100);
                const hasLeak = st.dropFromPrev !== null && st.dropFromPrev >= 15;
                const isPaid = st.id === "paid";
                return (
                  <div
                    key={st.id}
                    className="relative rounded-2xl border border-line bg-surface-2/30 p-4 transition-colors hover:bg-surface-2/50"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      {/* Left: Step Info */}
                      <div className="flex items-center gap-3.5 md:w-5/12">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                            isPaid
                              ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                              : "bg-brand/10 text-brand border border-brand/20"
                          }`}
                        >
                          {i + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-ink text-base">{st.label}</span>
                            {hasLeak && (
                              <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                                Drop -{st.dropFromPrev}%
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted mt-0.5">{st.sublabel}</p>
                        </div>
                      </div>

                      {/* Center: Wide Progress Bar */}
                      <div className="md:flex-1 md:px-6">
                        <div className="flex items-center justify-between text-[11px] font-medium text-muted mb-1.5">
                          <span>Reach of card openers</span>
                          <span className="font-bold text-ink">{continuedLabel(st.overallRate)}</span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-surface-3">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isPaid ? "bg-emerald-500" : "bg-gradient-to-r from-brand to-brand-2"
                            }`}
                            style={{ width: `${Math.max(st.people > 0 ? 2 : 0, reach)}%` }}
                          />
                        </div>
                      </div>

                      {/* Right: Metrics & Conversion */}
                      <div className="flex items-center justify-between md:justify-end gap-6 md:w-3/12 md:text-right">
                        {i > 0 && st.conversionFromPrev !== null ? (
                          <div className="text-left md:text-right">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted">Conversion</div>
                            <div className="text-xs font-bold text-ink tabular-nums">{st.conversionFromPrev}% transition</div>
                          </div>
                        ) : (
                          <div className="text-left md:text-right">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted">Baseline</div>
                            <div className="text-xs font-bold text-ink">100% baseline</div>
                          </div>
                        )}

                        <div className="min-w-[4rem] text-right">
                          <div className="text-2xl font-black text-ink tabular-nums">{st.people.toLocaleString()}</div>
                          <div className="text-xs text-muted font-medium">{continuedLabel(st.overallRate)}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Side-by-Side Detail Panels: Validation Friction & Rejections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 pt-2">
        {/* Panel 1: Client Validation Errors */}
        <div className="rounded-xl border border-line bg-surface-2/20 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">Form Validation Friction</h3>
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                {report.validationErrors.reduce((sum, v) => sum + v.people, 0).toLocaleString()} occurrences
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Mistakes or incomplete inputs encountered by users before submitting.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {report.validationErrors.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">No validation errors recorded in this date range.</p>
            ) : (
              report.validationErrors.map((err) => (
                <div key={err.id} className="flex items-center justify-between text-xs py-1.5 border-b border-line/40 last:border-0">
                  <span className="font-medium text-ink">{err.label}</span>
                  <span className="tabular-nums font-semibold text-ink">
                    {err.people.toLocaleString()}{" "}
                    <span className="text-muted font-normal">({continuedLabel(err.rate)})</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel 2: Decline & Processor Rejection Reasons */}
        <div className="rounded-xl border border-line bg-surface-2/20 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">Bank & Processor Declines</h3>
              <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                {report.declineReasons.reduce((sum, d) => sum + d.people, 0).toLocaleString()} declined
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Specific refusal codes returned by card issuers, 3D Secure challenges, and risk blocks.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {report.declineReasons.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">No payment declines recorded in this date range.</p>
            ) : (
              report.declineReasons.map((dec) => (
                <div key={dec.id} className="flex items-center justify-between text-xs py-1.5 border-b border-line/40 last:border-0">
                  <span className="font-medium text-ink">{dec.label}</span>
                  <span className="tabular-nums font-semibold text-rose-600">
                    {dec.people.toLocaleString()}{" "}
                    <span className="text-muted font-normal">({continuedLabel(dec.rate)})</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentMethodsSection({ groups }: { groups: PaymentMethodGroup[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Payment Methods & Friction</h2>
        <p className="mt-1 text-xs text-muted">
          Method selection distribution, completed Stripe charges, and payment decline rates.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {groups.map((group) => (
          <div key={group.id} className="card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-ink text-sm">{group.title}</h3>
                {group.id.includes("declined") && (
                  <span className="rounded bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                    Declines / Refusals
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">{group.note}</p>
            </div>

            <div className="mt-4 space-y-2.5">
              {group.rows.map((row) => {
                const reach = row.continued === null ? 0 : Math.min(row.continued, 100);
                return (
                  <div key={row.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{row.label}</span>
                      <span className="tabular-nums font-semibold text-ink">
                        {row.people.toLocaleString()}{" "}
                        <span className="text-muted font-normal">({continuedLabel(row.continued)})</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={`h-full rounded-full ${
                          group.id.includes("declined")
                            ? "bg-rose-500"
                            : "bg-gradient-to-r from-brand to-brand-2"
                        }`}
                        style={{ width: `${reach}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowComparisonTable({ comparison, activeFlow }: { comparison: FlowComparisonRow[]; activeFlow: string }) {
  const bestRate = Math.max(...comparison.map((r) => r.conversionRate ?? 0));

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line bg-surface-2/30 px-5 py-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Test Variant Performance</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Test Variant</th>
              <th className="px-4 py-3 text-right">Visitors</th>
              <th className="px-4 py-3 text-right">Completed</th>
              <th className="px-4 py-3 text-right">Leads</th>
              <th className="px-4 py-3 text-right">Viewed Pay</th>
              <th className="px-4 py-3 text-right">Clicked Pay</th>
              <th className="px-4 py-3 text-right">Trial Bought</th>
              <th className="px-4 py-3 text-right">Conversion</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((row) => {
              const isBest = bestRate > 0 && row.conversionRate === bestRate && comparison.length > 1;
              const isActive = row.flowId === activeFlow;
              return (
                <tr
                  key={row.flowId}
                  className={`border-t border-line transition-colors ${
                    isActive ? "bg-brand/5 font-semibold" : "hover:bg-surface-2/40"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink">{row.name}</span>
                      {isBest && (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
                          Top Performer
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted font-mono">{row.flowId}</div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.visitors.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.completedQuiz.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.emailLeads.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.openedPayment.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.clickedPayment.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink">{row.boughtTrial.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-extrabold text-brand">
                    {continuedLabel(row.conversionRate)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function usd(cents: number) {
  return formatMoney(cents, "USD", "en");
}

function chargedPriceLabel(groups: RevenueReport["trialPrices"]) {
  return formatChargedPrices(groups, (cents, currency) => {
    try {
      return formatMoney(cents, currency, "en");
    } catch {
      return `${cents} ${currency}`;
    }
  });
}

function expectedRenewals(count: number) {
  return (Math.round(count * 10) / 10).toLocaleString("en", { maximumFractionDigits: 1 });
}

function forecastSub(cohort: TrialRenewalCohort, forecast: RenewalForecast) {
  if (cohort.rate == null) {
    const waiting = forecast.activeTrials
      ? ` ${forecast.activeTrials.toLocaleString()} trials are still set to renew.`
      : "";
    return `Needs a trial-to-renewal rate from matured trials in this range.${waiting}`;
  }
  const count = `${expectedRenewals(forecast.expectedCount ?? 0)} expected renewals from ${forecast.activeTrials.toLocaleString()} trials still set to renew, at the list monthly price before tax.`;
  if (forecast.usdCents == null && forecast.skippedCurrencies.length) {
    return `${count} No list price for ${forecast.skippedCurrencies.join(", ")}.`;
  }
  return count;
}

function RevenueSection({ report, ctx, children }: { report: RevenueReport; ctx: DynamicsCtx; children?: ReactNode }) {
  const rates = `Converted at ${report.usdPerEur} USD per EUR and ${report.usdPerJpy} USD per JPY.`;
  const skipped = report.skippedCurrencies.length
    ? ` Charges in ${report.skippedCurrencies.join(", ")} were left out of the USD totals.`
    : "";
  const note = `${rates} Includes trial, upsell, and renewal charges. Refunded upsells and renewals are left out.${skipped}`;

  const cards: DynamicsCard[] = ([
    {
      id: "arppu",
      label: "ARPPU",
      value: report.arppuUsdCents == null ? "—" : usd(report.arppuUsdCents),
      sub: report.arppuUsdCents == null ? "No paid charges in a known currency." : "Average revenue per paying user, in US dollars.",
      valueClass: "text-4xl text-brand",
      subClass: "mt-2 text-sm text-muted",
      featured: true,
    },
    { id: "revenue", label: "Total revenue", value: usd(report.revenueUsdCents) },
    { id: "payingUsers", label: "Paying users", value: report.payingUsers.toLocaleString() },
  ] satisfies (Omit<DynamicsCard, "valueClass"> & { valueClass?: string })[]).map((c) => ({ valueClass: "text-2xl text-ink", ...c }));

  const productCards: DynamicsCard[] = [
    { id: "trialCount", kind: "count", label: "Trials bought", value: report.trialCount.toLocaleString(), sub: chargedPriceLabel(report.trialPrices), valueClass: "text-2xl text-ink" },
    { id: "trialRevenue", label: "Trial revenue", value: usd(report.trialUsdCents), valueClass: "text-2xl text-ink" },
    { id: "upsellCount", kind: "count", label: "Upsells bought", value: report.upsellCount.toLocaleString(), sub: chargedPriceLabel(report.upsellPrices), valueClass: "text-2xl text-ink" },
    { id: "reportRevenue", label: "Upsell revenue", value: usd(report.reportUsdCents), valueClass: "text-2xl text-ink" },
    { id: "renewalCount", kind: "count", label: "Renewals paid", value: report.renewalsCount.toLocaleString(), sub: chargedPriceLabel(report.renewalPrices), valueClass: "text-2xl text-ink" },
    { id: "renewalRevenue", label: "Renewal revenue", value: usd(report.renewalUsdCents), valueClass: "text-2xl text-ink" },
  ];

  return (
    <div className="space-y-4">
      <DynamicsCards cards={cards} ctx={ctx} gridClass="grid grid-cols-2 gap-4" />
      {children}
      <section aria-labelledby="trials-upsells-heading" className="card space-y-4 p-4 sm:p-5">
        <div>
          <h2 id="trials-upsells-heading" className="text-lg font-extrabold text-ink">Trials, upsells & renewals</h2>
          <p className="mt-1 text-xs text-muted">Quantity and the price actually charged. Revenue is the USD total for this range.</p>
        </div>
        <DynamicsCards cards={productCards} ctx={ctx} inset gridClass="grid grid-cols-2 gap-2 lg:grid-cols-3 sm:gap-3" />
      </section>
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}

function buildNavUrl(params: { range?: string; flow?: string; from?: string; to?: string; section?: "funnel" | "revenue" | "members"; country?: string }) {
  const p = new URLSearchParams();
  if (params.range && params.range !== "all") p.set("range", params.range);
  if (params.flow && params.flow !== "all") p.set("flow", params.flow);
  if (params.country && params.country !== "all") p.set("country", params.country);
  if (params.section && params.section !== "funnel") p.set("section", params.section);
  if (params.from) p.set("from", params.from);
  if (params.to) p.set("to", params.to);
  const q = p.toString();
  return q ? `/funnel?${q}` : "/funnel";
}

function GeoDiagnosticsSection({
  diagnostics,
  activeCountry,
  activeFlow,
  section,
  range,
  from,
  to,
}: {
  diagnostics: CountryDiagnostics;
  activeCountry: string;
  activeFlow: string;
  section: "funnel" | "revenue";
  range?: string | null;
  from?: string;
  to?: string;
}) {
  const link = (country: string) =>
    buildNavUrl({ range: range ?? undefined, flow: activeFlow, from, to, section, country });

  if (diagnostics.allCountries.length === 0) {
    return (
      <div className="card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Country Performance Diagnostics</h3>
        <p className="mt-2 text-xs text-muted">No geo-tagged visitor traffic recorded yet in this time range.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 2 Quick Diagnostic Callout Cards: Best vs Worst Converting */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Best Converting Countries */}
        <div className="card p-5 border-emerald-500/20 bg-emerald-500/[0.02]">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 font-bold text-xs">
                🏆
              </span>
              <h3 className="text-sm font-extrabold text-ink">Best Converting Geos (High ROI)</h3>
            </div>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              Trial Conversion
            </span>
          </div>

          <div className="mt-3 divide-y divide-line/60">
            {diagnostics.bestConverting.length === 0 ? (
              <p className="py-4 text-xs text-muted">No paid conversions in this date range yet.</p>
            ) : (
              diagnostics.bestConverting.map((c) => {
                const isSelected = activeCountry === c.country;
                return (
                  <div key={c.country} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-ink">{c.name}</span>
                        <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                          {c.country}
                        </span>
                      </div>
                      <div className="mt-0.5 text-muted text-[11px]">
                        {c.boughtTrial} buyer{c.boughtTrial === 1 ? "" : "s"} from {c.visitors.toLocaleString()} visitor{c.visitors === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="font-black text-emerald-600 text-sm">
                          {continuedLabel(c.conversionRate)}
                        </span>
                      </div>
                      <a
                        href={link(isSelected ? "all" : c.country)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          isSelected
                            ? "bg-brand text-white shadow-xs"
                            : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
                        }`}
                      >
                        {isSelected ? "Filtered ✓" : "Filter"}
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Worst Converting Countries */}
        <div className="card p-5 border-rose-500/20 bg-rose-500/[0.02]">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 font-bold text-xs">
                ⚠️
              </span>
              <h3 className="text-sm font-extrabold text-ink">Worst Converting Geos (Traffic Leaks)</h3>
            </div>
            <span className="text-[11px] font-bold text-rose-600 bg-rose-500/10 px-2 py-0.5 rounded-full">
              Underperforming
            </span>
          </div>

          <div className="mt-3 divide-y divide-line/60">
            {diagnostics.worstConverting.length === 0 ? (
              <p className="py-4 text-xs text-muted">No high-leakage countries detected.</p>
            ) : (
              diagnostics.worstConverting.map((c) => {
                const isSelected = activeCountry === c.country;
                return (
                  <div key={c.country} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-ink">{c.name}</span>
                        <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                          {c.country}
                        </span>
                      </div>
                      <div className="mt-0.5 text-muted text-[11px]">
                        {c.visitors.toLocaleString()} visitor{c.visitors === 1 ? "" : "s"} &bull; {c.emailLeads} lead{c.emailLeads === 1 ? "" : "s"} &bull; {c.boughtTrial} buyer{c.boughtTrial === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className={`font-black text-sm ${c.boughtTrial === 0 ? "text-rose-600 font-bold" : "text-ink"}`}>
                          {continuedLabel(c.conversionRate)}
                        </span>
                      </div>
                      <a
                        href={link(isSelected ? "all" : c.country)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          isSelected
                            ? "bg-brand text-white shadow-xs"
                            : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
                        }`}
                      >
                        {isSelected ? "Filtered ✓" : "Filter"}
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Comprehensive Country Performance Table */}
      <details className="group card overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 border-b border-line bg-surface-2/30 px-5 py-3 select-none [&::-webkit-details-marker]:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-2 text-muted transition-transform group-open:rotate-90">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted">All Countries Breakdown</h3>
              <p className="mt-0.5 text-xs text-muted">Complete conversion funnel statistics by visitor country.</p>
            </div>
          </div>
          {activeCountry !== "all" && (
            <a href={link("all")} className="text-xs font-bold text-brand hover:underline">
              Show All Countries &rarr;
            </a>
          )}
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3 text-right">Visitors</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Viewed Pay</th>
                <th className="px-4 py-3 text-right">Trial Buyers</th>
                <th className="px-4 py-3 text-right">Conversion</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {diagnostics.allCountries.map((row) => {
                const isActive = row.country === activeCountry;
                return (
                  <tr
                    key={row.country}
                    className={`border-t border-line transition-colors ${
                      isActive ? "bg-brand/5 font-semibold" : "hover:bg-surface-2/40"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink">{row.name}</span>
                        <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-xs text-muted">
                          {row.country}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.visitors.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted">{continuedLabel(row.completionRate)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.emailLeads.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.openedPayment.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink">{row.boughtTrial.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-extrabold text-brand">
                      {continuedLabel(row.conversionRate)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-ink">
                      {usd(row.revenueUsdCents)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={link(isActive ? "all" : row.country)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          isActive
                            ? "bg-brand text-white shadow-xs"
                            : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
                        }`}
                      >
                        {isActive ? "Filtered ✓" : "Filter"}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function AnalyticsHeader({
  section,
  activeFlow,
  activeCountry,
  availableCountries,
  flows,
  availableFlows,
  range,
  from,
  to,
  fromKey,
  toKey,
  displayLabel,
  isCustom,
  todayKey,
  yesterdayKey,
}: {
  section: "funnel" | "revenue" | "members";
  activeFlow: string;
  activeCountry: string;
  availableCountries: { code: string; name: string }[];
  flows: ReturnType<typeof getQuizFlows>;
  availableFlows: ReturnType<typeof getQuizFlows>[string][];
  range: FunnelRange | null;
  from?: string;
  to?: string;
  fromKey: string;
  toKey: string;
  displayLabel: string;
  isCustom: boolean;
  todayKey: string;
  yesterdayKey: string;
}) {
  const link = (flow: string, next: "funnel" | "revenue" | "members", country = activeCountry) =>
    buildNavUrl({ range: range ?? undefined, flow, from, to, section: next, country });
  const membersView = section === "members";
  const pill = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-bold transition ${active ? "bg-brand text-white font-extrabold shadow-sm" : "bg-surface-2 text-muted hover:text-ink"}`;

  return (
    <div className="card p-4 sm:p-6 space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">Analytics</span>
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-bold text-muted" title="All reporting dates and metrics are calculated in UTC+3">
              UTC+3
            </span>
            <div className="flex items-center rounded-xl bg-surface-2 p-1 gap-1">
              <a href={link(activeFlow, "funnel")} className={pill(section === "funnel")}>
                Funnel
              </a>
              <a href={link(activeFlow, "revenue")} className={pill(section === "revenue")}>
                Revenue
              </a>
              <a href={link(activeFlow, "members")} className={pill(section === "members")}>
                Members
              </a>
            </div>
            {activeFlow === "quiz" && (
              <span className="rounded-full bg-brand/10 border border-brand/20 px-2.5 py-0.5 text-xs font-bold text-brand">
                /quiz Experiment
              </span>
            )}
            {activeFlow !== "all" && activeFlow !== "quiz" && (
              <span className="rounded-full bg-surface-3 px-2.5 py-0.5 text-xs font-bold text-muted">
                {flows[activeFlow]?.name ?? activeFlow}
              </span>
            )}
            {activeCountry !== "all" && (
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                <span>Geo: {activeCountry}</span>
                <a href={link(activeFlow, section, "all")} className="hover:text-emerald-800" title="Clear country filter">✕</a>
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-black text-ink md:text-3xl">
            {membersView
              ? "Members"
              : activeFlow === "quiz"
              ? section === "revenue"
                ? `Revenue: /quiz Experiment${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
                : `Quiz Funnel: /quiz Experiment${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
              : section === "revenue"
              ? `Revenue${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
              : `Quiz Funnel & Split Tests${activeCountry !== "all" ? ` (${activeCountry})` : ""}`}
          </h1>
          <p className="mt-1 text-xs text-muted max-w-xl">
            {membersView
              ? "How paying members use the platform: activity, time spent, dead accounts and levels."
              : activeFlow === "quiz"
              ? "All funnel and revenue metrics strictly isolated for visitors touching the dedicated /quiz URL."
              : section === "revenue"
              ? "Average revenue per paying customer, in US dollars."
              : "Track customer journey progression from quiz landing to member onboarding."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {!membersView && (
            <CountryPicker
              activeCountry={activeCountry}
              activeFlow={activeFlow}
              section={section}
              range={range}
              from={from}
              to={to}
              availableCountries={availableCountries}
            />
          )}
          <ThemeToggle />
        </div>
      </div>

      {/* Traffic Source Segmentation Tabs (not applicable to member metrics) */}
      {!membersView && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted mr-1">Traffic Tab:</span>
          <a
            href={link("all", section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === "all"
                ? "bg-ink text-surface shadow-sm"
                : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
            }`}
          >
            All Traffic
          </a>
          <a
            href={link("default", section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === "default"
                ? "bg-ink text-surface shadow-sm"
                : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
            }`}
          >
            /test
          </a>
          <a
            href={link("quiz", section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
              activeFlow === "quiz"
                ? "bg-brand text-white font-extrabold shadow-sm ring-2 ring-brand/30"
                : "bg-brand/10 text-brand hover:bg-brand/20"
            }`}
          >
            <span className={`inline-block h-2 w-2 rounded-full ${activeFlow === "quiz" ? "bg-white" : "bg-brand"}`} />
            /quiz
          </a>
          {availableFlows
            .filter((f) => f.id !== "default" && f.id !== "quiz")
            .map((f) => (
              <a
                key={f.id}
                href={link(f.id, section)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeFlow === f.id
                    ? "bg-ink text-surface shadow-sm"
                    : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
                }`}
              >
                {f.name}
              </a>
            ))}
        </div>
      </div>}

      {!membersView && activeFlow === "quiz" && (
        <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />
            <span className="font-bold text-brand">/quiz Experiment Active:</span>
            <span className="text-muted">Showing statistics exclusively for users who entered through the /quiz funnel.</span>
          </div>
          <a href={link("all", section)} className="font-semibold text-brand hover:underline">
            View All Traffic &rarr;
          </a>
        </div>
      )}

      <div className="border-t border-line pt-4">
        <DateRangeFilter
          currentRange={range}
          fromKey={fromKey}
          toKey={toKey}
          activeFlow={activeFlow}
          activeCountry={activeCountry}
          section={section}
          displayLabel={displayLabel}
          isCustom={isCustom}
          todayKey={todayKey}
          yesterdayKey={yesterdayKey}
        />
      </div>
    </div>
  );
}

export default async function FunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; error?: string; from?: string; to?: string; flow?: string; section?: string; country?: string }>;
}) {
  const sp = await searchParams;
  if (!(await hasFunnelAccess())) {
    return (
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <form action={unlockFunnel} className="card w-full max-w-sm space-y-4 p-6">
          <h1 className="text-xl font-extrabold">Quiz funnel</h1>
          <p className="text-sm text-muted">Enter the analytics password to see where people leave the quiz.</p>
          {sp.error && <p className="text-sm font-semibold text-red-700">That password is not right.</p>}
          <input
            name="secret"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
            aria-label="Analytics password"
          />
          <button className="btn btn-primary btn-block">Open</button>
        </form>
      </main>
    );
  }

  const flows = getQuizFlows();
  const availableFlows = Object.values(flows);
  const activeFlow = sp.flow && (sp.flow === "all" || flows[sp.flow]) ? sp.flow : "all";

  const availableCountries = getAvailableCountries();
  const requestedCountry = sp.country?.toUpperCase();
  const activeCountry = requestedCountry && availableCountries.some((c) => c.code.toUpperCase() === requestedCountry)
    ? requestedCountry
    : "all";
  const selectedCountry = activeCountry === "all" ? null : activeCountry;

  const dateBounds = resolveDateBounds({ range: sp.range, from: sp.from, to: sp.to });
  const { since, until, range, fromKey, toKey, todayKey, yesterdayKey, displayLabel, isCustom } = dateBounds;
  const section = sp.section === "revenue" ? "revenue" : sp.section === "members" ? "members" : "funnel";
  const selectedFlowId = activeFlow === "all" ? null : activeFlow;
  const geoDiagnostics = countryDiagnosticsReport(since, until, selectedFlowId);
  const last7 = resolveDateBounds({ range: "7" });
  const dynamicsCtx: DynamicsCtx = {
    from: fromKey,
    to: toKey,
    flow: activeFlow,
    country: activeCountry,
    previewFrom: last7.fromKey,
    previewTo: last7.toKey,
  };

  const header = (
    <AnalyticsHeader
      section={section}
      activeFlow={activeFlow}
      activeCountry={activeCountry}
      availableCountries={availableCountries}
      flows={flows}
      availableFlows={availableFlows}
      range={range}
      from={sp.from}
      to={sp.to}
      fromKey={fromKey}
      toKey={toKey}
      displayLabel={displayLabel}
      isCustom={isCustom}
      todayKey={todayKey}
      yesterdayKey={yesterdayKey}
    />
  );

  if (section === "members") {
    const memberSeries = membersDynamics(fromKey, toKey);
    const memberPreview = sliceView(memberSeries, last7.fromKey, last7.toKey) ?? membersDynamics(last7.fromKey, last7.toKey);
    return (
      <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-hidden">
        {header}
        <MembersSection report={membersReport(since, until)} dynamics={memberSeries} preview={memberPreview} rangeLabel={displayLabel} />
      </main>
    );
  }

  if (section === "revenue") {
    const revenue = revenueReport(since, until, selectedFlowId, selectedCountry);
    const cohort = trialRenewalReport(since, until, selectedFlowId, selectedCountry);
    const forecast = renewalForecastReport(cohort.rate, selectedFlowId, selectedCountry);
    const profitInput = {
      revenueUsdCents: revenue.revenueUsdCents,
      country: activeCountry,
      flow: activeFlow,
      fromKey,
      toKey,
      isAllTime: range === "all" && !isCustom,
    };
    return (
      <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-hidden">
        {header}
        <RevenueSection report={revenue} ctx={dynamicsCtx}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              label="Trial to first renewal"
              value={continuedLabel(cohort.rate)}
              sub={
                cohort.matured === 0
                  ? "No trial in this range has finished its trial window yet."
                  : `${cohort.converted.toLocaleString()} of ${cohort.matured.toLocaleString()} matured trials paid a first renewal.`
              }
            />
            <MetricCard
              label="Renewal forecast"
              value={forecast.usdCents == null ? "—" : usd(forecast.usdCents)}
              sub={forecastSub(cohort, forecast)}
            />
            <Suspense fallback={<ProfitFallback />}>
              <ProfitCard {...profitInput} />
            </Suspense>
          </div>
        </RevenueSection>
        <Suspense fallback={<StripeBalanceFallback />}>
          <StripeBalanceSection />
        </Suspense>
        <MetaAdsSection activeFlow={activeFlow} selectedCountry={selectedCountry} dateBounds={dateBounds} />
        <GeoDiagnosticsSection
          diagnostics={geoDiagnostics}
          activeCountry={activeCountry}
          activeFlow={activeFlow}
          section={section}
          range={range}
          from={sp.from}
          to={sp.to}
        />
      </main>
    );
  }

  const comparison = funnelComparisonReport(since, until, selectedCountry);
  const rows = funnelReport(since, until, selectedFlowId, selectedCountry);
  const macro = macroFunnelReport(since, until, selectedFlowId, comparison, selectedCountry);
  const methods = paymentMethodReport(since, until, selectedFlowId, selectedCountry);
  const checkout = checkoutFormReport(since, until, selectedFlowId, selectedCountry);
  const cardReport = cardCheckoutReport(since, until, selectedFlowId, selectedCountry);
  const outcomes = payOutcomeReport(since, until, selectedFlowId, selectedCountry);
  const failures = payFailuresReport(since, until, selectedFlowId, selectedCountry);

  // Split steps into quiz questions and post-quiz lead/checkout steps
  const quizEndIndex = rows.findIndex((r) => AFTER_QUIZ_STEPS.includes(r.id));
  const questionRows = quizEndIndex === -1 ? rows : rows.slice(0, quizEndIndex);
  const postQuizRows = quizEndIndex === -1 ? [] : rows.slice(quizEndIndex);

  const kpis: DynamicsCard[] = [
    {
      id: "visitors",
      label: "Total Visitors",
      value: macro.visitors.toLocaleString(),
      sub:
        activeCountry !== "all"
          ? `${activeCountry} traffic (${activeFlow === "all" ? "all variants" : flows[activeFlow]?.name ?? "selected variant"})`
          : activeFlow === "all"
          ? "Across all quiz variants"
          : flows[activeFlow]?.name ?? "Selected variant",
      valueClass: "text-3xl text-ink",
    },
    {
      id: "completionRate",
      label: "Quiz Completion",
      value: continuedLabel(macro.completionRate),
      sub: `${macro.completedQuiz.toLocaleString()} finished questions`,
      valueClass: "text-3xl text-ink",
    },
    {
      id: "trialConversionRate",
      label: "Trial Conversion",
      value: continuedLabel(macro.trialConversionRate),
      sub: `${macro.boughtTrial.toLocaleString()} buyers (${continuedLabel(macro.paymentClickRate)} clicked pay)`,
      valueClass: "text-3xl text-brand",
    },
    {
      id: "upsellTakeRate",
      label: "Booster Take Rate",
      value: continuedLabel(macro.upsellTakeRate),
      sub: `${macro.boughtUpsell.toLocaleString()} of trial members purchased`,
      valueClass: "text-3xl text-accent",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-hidden">
      {header}

      {/* Executive KPI Summary Cards */}
      <DynamicsCards cards={kpis} ctx={dynamicsCtx} gridClass="grid grid-cols-2 gap-4 lg:grid-cols-4" />

      {/* Visual Macro Milestone Funnel */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">Macro Milestone Funnel</h2>
            <p className="text-xs text-muted">Customer conversion through the critical stages of the acquisition flow.</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {macro.stages.map((st, i) => {
            const reach = st.overallRate === null ? 0 : Math.min(st.overallRate, 100);
            return (
              <div key={st.id} className="relative flex flex-col justify-between rounded-xl border border-line bg-surface-2/40 p-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-semibold">{i + 1}. {st.label}</span>
                  </div>
                  <div className="mt-2 text-xl font-black text-ink tabular-nums">{st.people.toLocaleString()}</div>
                  <div className="mt-0.5 text-xs text-muted tabular-nums">
                    {continuedLabel(st.overallRate)} reach
                  </div>
                </div>

                <div className="mt-3">
                  {i > 0 && st.conversionFromPrev !== null && (
                    <div className="mb-1 text-[11px] font-semibold text-muted">
                      <span className="text-brand font-bold">{st.conversionFromPrev}%</span> transition
                    </div>
                  )}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2"
                      style={{ width: `${reach}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Geo Performance Diagnostics */}
      <GeoDiagnosticsSection
        diagnostics={geoDiagnostics}
        activeCountry={activeCountry}
        activeFlow={activeFlow}
        section={section}
        range={range}
        from={sp.from}
        to={sp.to}
      />

      {/* Drop-Off Funnel: Quiz Questions first, then Results / Lead Capture / Monetization */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-ink">
              {activeFlow === "all" ? "Detailed Step-by-Step Drop-Off" : `${flows[activeFlow]?.name ?? activeFlow} Detailed Steps`}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Step retention measures share of first-step visitors. Step Drop highlights drop-off between consecutive screens.
            </p>
          </div>
        </div>

        {/* Quiz Questions & Screens (Collapsible Accordion to avoid 50-row visual clutter) */}
        {questionRows.length > 0 && (
          <details className="group card overflow-hidden" open>
            <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 transition hover:bg-surface-2/60 select-none">
              <div className="flex items-center gap-2.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-2 text-muted group-open:rotate-90 transition-transform">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div>
                  <span className="text-sm font-bold text-ink">
                    Quiz Questions & Interstitials ({questionRows.length} screens)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="hidden sm:inline font-medium text-muted">
                  {questionRows[0]?.people.toLocaleString() ?? 0} started → {questionRows[questionRows.length - 1]?.people.toLocaleString() ?? 0} finished
                </span>
                <span className="rounded-md bg-brand/10 px-2 py-0.5 font-bold text-brand">
                  {continuedLabel(questionRows[questionRows.length - 1]?.continued ?? null)} completed quiz
                </span>
              </div>
            </summary>
            <div className="border-t border-line overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="w-[52%] px-4 py-3">Question / Interstitial</th>
                    <th className="px-4 py-3 text-right">Reached</th>
                    <th className="px-4 py-3 text-right">Retention</th>
                    <th className="px-4 py-3 text-right">Step Drop</th>
                  </tr>
                </thead>
                <tbody>
                  <StepRows rows={questionRows} />
                </tbody>
              </table>
            </div>
          </details>
        )}

        {/* Results, Lead Capture & Monetization Steps */}
        {postQuizRows.length > 0 && (
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-surface-2/40 px-5 py-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Results, Lead Capture & Monetization Steps</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="w-[52%] px-4 py-3">Funnel Step</th>
                    <th className="px-4 py-3 text-right">Reached</th>
                    <th className="px-4 py-3 text-right">Retention</th>
                    <th className="px-4 py-3 text-right">Step Drop</th>
                  </tr>
                </thead>
                <tbody>
                  <StepRows rows={postQuizRows} />
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Checkout Form Dwell Time Distribution */}
      <CheckoutForm report={checkout} />

      {/* Card Checkout Diagnostics & Abandonment */}
      <CardCheckoutDiagnostics report={cardReport} outcomes={outcomes} failures={failures} />

      {/* Payment Methods & Risk Analytics */}
      <PaymentMethodsSection groups={methods} />
    </main>
  );
}
