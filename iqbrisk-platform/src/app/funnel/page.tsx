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
  firstSplitVisitStart,
  firstStepVisitStart,
  getAvailableCountries,
  splitConversionReport,
  stepSplitConversionReport,
  macroFunnelReport,
  paymentMethodReport,
  payFailuresReport,
  payOutcomeReport,
  renewalForecastReport,
  resolveDateBounds,
  revenueReport,
  splitGuardrailsReport,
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
  type SplitConversionReport,
  type SplitConversionRow,
  type SplitVisitStart,
  type VariantGuardrails,
} from "@/lib/funnel";
import { formatChargedPrices, type RenewalForecast, type TrialRenewalCohort } from "@/lib/revenue-metrics";
import { getExperiment } from "@/lib/experiments";
import { analyticsFlowLabel, getQuizFlows, isAnalyticsFlowParam, normalizeAnalyticsFlow, AFTER_QUIZ_STEPS, TEST_ANALYTICS_FLOW, TEST_SPLIT_FLOWS, TEST_SPLIT_VARIANT } from "@/lib/quiz-flows";
import { ACTIVE_TEST_EXPERIMENT, STEP_Q18_EXPERIMENT, experimentTableConfig } from "@/lib/test-flows";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DateRangeFilter } from "./DateRangeFilter";
import { CountryPicker } from "./CountryPicker";
import { ExperimentControl, type ExperimentView } from "./ExperimentControl";
import { MetaAdsSection } from "./MetaAdsSection";
import { MembersDeadSection, MembersLevelsSection, MembersOverviewSection } from "./MembersSection";
import { membersDeadReport, membersDynamics, membersLevelsReport, membersOverview } from "@/lib/members-report";
import { CountryTable } from "./CountryTable";
import { CohortTable } from "./CohortTable";
import { cohortReport } from "@/lib/cohort-report";
import { MetricCard, RevenueProfitCard, StripeBalanceFallback, StripeBalanceSection } from "./RevenueExtras";
import { DynamicsCards, type DynamicsCard } from "./dynamics/DynamicsCards";
import { sliceView } from "./dynamics/metrics";
import { analyticsKey, cachedAnalytics } from "@/lib/analytics-cache";

type CachePart = string | number | null | undefined | Date;

/** Cache a heavy analytics report for the short TTL, keyed by its filter inputs. */
function cachedReport<T>(name: string, compute: () => T, ...parts: CachePart[]): T {
  return cachedAnalytics(analyticsKey(name, ...parts), compute);
}

function TabBodyFallback() {
  return (
    <div className="card p-6 text-sm text-muted" role="status">
      Загрузка аналитики…
    </div>
  );
}

function SectionFallback() {
  return (
    <div className="card p-6 text-sm text-muted" role="status">
      Загрузка раздела…
    </div>
  );
}

/** Lets a tab body suspend without declaring a component inside the page render. */
async function AsyncBody({ load }: { load: () => Promise<ReactNode> }) {
  return <>{await load()}</>;
}

type DynamicsCtx = { from: string; to: string; flow: string; country: string; previewFrom: string; previewTo: string };

/** Share of the comparison step. Always shows two decimals (47.32%, 0.4%, 0.09%). */
function continuedLabel(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value > 0 && value < 0.005) return "<0.01%";
  return `${(Math.round(value * 100) / 100).toFixed(2)}%`;
}

/** Complementary error function (Abramowitz & Stegun 7.1.26, max error 1.5e-7). */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
  return sign * y;
}

type SplitAnalysis = {
  leaderFlowId: string | null;
  deltaPp: number | null;
  confidence: number | null;
  status: "waiting" | "low_sample" | "confident" | "leaning" | "noise" | "tie";
  totalFrom: number;
  skewed: boolean;
  missingLabel: string | null;
};

type SplitCardConfig = {
  variantA: string;
  variantB: string;
  labelA: string;
  labelB: string;
  title: string;
  titleShort: string;
  metricLabel: string;
  minSample: number;
  scopeNote?: string;
  ariaLabel?: string;
};

const OFFER_SPLIT_CARD_CONFIG: SplitCardConfig = {
  variantA: ACTIVE_TEST_EXPERIMENT.variantA,
  variantB: ACTIVE_TEST_EXPERIMENT.variantB,
  labelA: ACTIVE_TEST_EXPERIMENT.labelA,
  labelB: ACTIVE_TEST_EXPERIMENT.labelB,
  title: ACTIVE_TEST_EXPERIMENT.title,
  titleShort: ACTIVE_TEST_EXPERIMENT.titleShort,
  metricLabel: ACTIVE_TEST_EXPERIMENT.metricLabel,
  minSample: ACTIVE_TEST_EXPERIMENT.minSample,
  scopeNote: "Считаются только визиты /test original и /test new, без трафика /quiz.",
};

function shortVariantLabel(label: string) {
  return label.replace(/^[AB]\s*·\s*/, "");
}

function analyzeSplit(
  rows: SplitConversionRow[],
  minSample: number,
  variantA: string = ACTIVE_TEST_EXPERIMENT.variantA,
  variantB: string = ACTIVE_TEST_EXPERIMENT.variantB,
): SplitAnalysis {
  const a = rows.find((r) => r.flowId === variantA);
  const b = rows.find((r) => r.flowId === variantB);
  const nA = a?.reachedFrom ?? 0;
  const nB = b?.reachedFrom ?? 0;
  const kA = a?.reachedTo ?? 0;
  const kB = b?.reachedTo ?? 0;
  const totalFrom = nA + nB;

  if (!a || !b || nA === 0 || nB === 0) {
    const missingLabel = nA === 0 && nB === 0 ? "Нет визитов" : nB === 0 ? "Ждём данные B" : "Ждём данные A";
    return { leaderFlowId: null, deltaPp: null, confidence: null, status: "waiting", totalFrom, skewed: false, missingLabel };
  }

  const pA = kA / nA;
  const pB = kB / nB;
  const diff = pA - pB;
  const deltaPp = Math.abs(diff) * 100;
  const shareA = nA / totalFrom;
  const skewed = shareA > 0.65 || shareA < 0.35;

  const leaderFlowId = pA === pB ? null : pA > pB ? a.flowId : b.flowId;
  const pooled = (kA + kB) / totalFrom;
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
  const confidence = se > 0 ? Math.max(0, Math.min(99.9, erfApprox(Math.abs(diff) / se / Math.SQRT2) * 100)) : null;

  if (nA < minSample || nB < minSample) {
    return { leaderFlowId, deltaPp, confidence, status: "low_sample", totalFrom, skewed, missingLabel: null };
  }
  if (!leaderFlowId || deltaPp < 0.01) {
    return { leaderFlowId: null, deltaPp: 0, confidence: 0, status: "tie", totalFrom, skewed, missingLabel: null };
  }
  if (confidence !== null && confidence >= 95) {
    return { leaderFlowId, deltaPp, confidence, status: "confident", totalFrom, skewed, missingLabel: null };
  }
  if (confidence !== null && confidence >= 80) {
    return { leaderFlowId, deltaPp, confidence, status: "leaning", totalFrom, skewed, missingLabel: null };
  }
  return { leaderFlowId, deltaPp, confidence, status: "noise", totalFrom, skewed, missingLabel: null };
}

function formatPp(value: number) {
  return `${(Math.round(value * 10) / 10).toFixed(1)} п.п.`;
}

type FairToggle = {
  href: string;
  active: boolean;
  startLabel: string | null;
  disabled: boolean;
};

function FairStartButton({ toggle }: { toggle: FairToggle }) {
  const label = toggle.active ? "Вернуть прежний период" : "С запуска B";
  const detail = toggle.startLabel ? ` · ${toggle.startLabel}` : "";
  if (toggle.disabled) {
    return (
      <span className="inline-flex rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted" title="Пока нет визитов потока B">
        {label}{detail}
      </span>
    );
  }
  return (
    <a
      href={toggle.href}
      className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-bold transition ${
        toggle.active ? "bg-brand text-white hover:bg-brand/90" : "bg-purple-600 text-white hover:bg-purple-700"
      }`}
    >
      {label}{toggle.active ? "" : detail}
    </a>
  );
}

function SplitComparisonCard({
  report,
  config = OFFER_SPLIT_CARD_CONFIG,
  fairToggle,
  showScopeNote = false,
  experiment,
}: {
  report: SplitConversionReport;
  config?: SplitCardConfig;
  fairToggle?: FairToggle | null;
  showScopeNote?: boolean;
  experiment?: ExperimentView | null;
}) {
  const { rows, excludedCrossovers } = report;
  const analysis = analyzeSplit(rows, config.minSample, config.variantA, config.variantB);
  const shareFor = (n: number) => (analysis.totalFrom > 0 ? Math.round((n / analysis.totalFrom) * 100) : 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-500/20 bg-surface shadow-sm">
      <div className="p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-line/70">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
            A/B
          </span>
          <span className="text-sm font-extrabold text-ink">
            {showScopeNote ? config.title : config.titleShort}
          </span>
          {analysis.status === "waiting" && (
            <span className="rounded-md bg-surface-3 px-2 py-0.5 text-[11px] font-bold text-muted">
              {analysis.missingLabel}
            </span>
          )}
        </div>
        {fairToggle && <FairStartButton toggle={fairToggle} />}
      </div>

      {showScopeNote && config.scopeNote && (
        <p className="mt-2.5 text-[11px] text-muted">{config.scopeNote}</p>
      )}
      {excludedCrossovers > 0 && (
        <p className="mt-1.5 text-[11px] text-muted">
          Исключено смешанных сессий (видели и A, и B):{" "}
          <strong className="font-semibold text-ink tabular-nums">{excludedCrossovers.toLocaleString()}</strong>
        </p>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map((split) => {
          const isA = split.flowId === config.variantA;
          const isLeader = analysis.leaderFlowId === split.flowId;
          const isConfidentWin = isLeader && analysis.status === "confident";
          const isLeaningWin = isLeader && analysis.status === "leaning";
          const conversion = split.conversion;
          const barWidth = conversion === null ? 0 : Math.min(conversion, 100);
          const dropped = Math.max(0, split.reachedFrom - split.reachedTo);
          const dropPct = split.reachedFrom > 0
            ? Math.max(0, Math.min(100, Math.round((dropped / split.reachedFrom) * 1000) / 10))
            : null;
          const trafficShare = shareFor(split.reachedFrom);

          const cardTone = isConfidentWin
            ? "border-emerald-500/40 bg-emerald-500/10"
            : isLeaningWin
            ? "border-brand/35 bg-brand/5"
            : "border-line bg-surface-2/40";
          const barTone = isConfidentWin
            ? "bg-emerald-500"
            : isLeaningWin
            ? "bg-brand"
            : isA
            ? "bg-brand/60"
            : "bg-purple-500/70";

          return (
            <div key={split.flowId} className={`rounded-xl border p-3.5 transition-colors ${cardTone}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                      isA
                        ? "bg-brand/15 text-brand"
                        : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                    }`}
                  >
                    {isA ? "A" : "B"}
                  </span>
                  <span className="truncate text-sm font-bold text-ink">
                    {shortVariantLabel(isA ? config.labelA : config.labelB)}
                  </span>
                </div>
                {isConfidentWin && analysis.deltaPp !== null ? (
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
                    +{formatPp(analysis.deltaPp)} выше
                  </span>
                ) : isLeaningWin && analysis.deltaPp !== null ? (
                  <span className="rounded-md bg-brand/15 px-2 py-0.5 text-[11px] font-bold text-brand tabular-nums">
                    +{formatPp(analysis.deltaPp)}
                  </span>
                ) : analysis.totalFrom > 0 ? (
                  <span className="text-[11px] font-semibold text-muted tabular-nums">
                    трафик {trafficShare}%
                  </span>
                ) : null}
              </div>

              {split.reachedFrom === 0 ? (
                <div className="mt-3 py-2 text-xs font-medium text-muted">
                  В выбранном периоде ещё нет визитов.
                </div>
              ) : (
                <>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span
                      className={`text-2xl font-black tracking-tight tabular-nums ${
                        isConfidentWin
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-ink"
                      }`}
                    >
                      {continuedLabel(conversion)}
                    </span>
                    <span className="text-xs font-medium text-muted">{config.metricLabel}</span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                      style={{ width: `${Math.max(split.reachedTo > 0 ? 2 : 0, barWidth)}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs tabular-nums">
                    <span className="text-muted">
                      Дошли:{" "}
                      <strong className="font-bold text-ink">{split.reachedTo.toLocaleString()}</strong>
                      {" из "}
                      <strong className="font-semibold text-ink">{split.reachedFrom.toLocaleString()}</strong>
                    </span>
                    <span className="text-muted">
                      Отток: {dropped.toLocaleString()}
                      {dropPct !== null ? ` (−${dropPct}%)` : ""}
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {fairToggle && !fairToggle.active && !fairToggle.disabled && analysis.skewed && (
        <p className="mt-2.5 text-[11px] text-muted">
          Трафик распределён неравномерно — нажмите «С запуска B», чтобы сравнить оба варианта с одной точки.
        </p>
      )}
      </div>
      {experiment && <ExperimentControl experiment={experiment} ariaLabel={config.ariaLabel} />}
    </div>
  );
}

type StepSplitEntry = {
  report: SplitConversionReport;
  config: SplitCardConfig;
  fairToggle?: FairToggle | null;
  showScopeNote?: boolean;
  experiment?: ExperimentView | null;
};

function StepRows({
  rows,
  showDrop = true,
  halfSplit,
  fairToggle,
  showHalfScopeNote = false,
  stepSplits,
}: {
  rows: FunnelRow[];
  showDrop?: boolean;
  halfSplit?: SplitConversionReport | null;
  fairToggle?: FairToggle | null;
  showHalfScopeNote?: boolean;
  stepSplits?: Record<string, StepSplitEntry>;
}) {
  return rows.flatMap((row) => {
    const reach = row.continued === null ? 0 : Math.min(row.continued, 100);
    const hasLeak = showDrop && row.dropToNext !== null && row.dropToNext !== undefined && row.dropToNext >= 15;
    const isSplitHalf = Boolean(halfSplit && row.id === "half");
    const stepSplit = stepSplits?.[row.id];
    const showSplitBadge = isSplitHalf || Boolean(stepSplit);
    const main = (
      <tr key={row.id} className="border-t border-line transition-colors hover:bg-surface-2/40">
        <td className="px-3 py-1.5">
          <div className="relative min-h-8 overflow-hidden rounded-lg bg-surface-2">
            <div
              className="absolute inset-y-0 left-0 bg-brand/20"
              style={{ width: `${reach}%`, minWidth: row.people > 0 && reach < 100 ? 2 : undefined }}
              aria-hidden
            />
            <div className="relative flex min-h-8 items-center justify-between gap-2 px-3">
              <span className="flex items-center gap-2 font-medium text-ink">
                {row.label}
                {showSplitBadge && (
                  <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                    A + B
                  </span>
                )}
              </span>
              {hasLeak && (
                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                  Ушли -{row.dropToNext}%
                </span>
              )}
            </div>
          </div>
        </td>
        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-ink">{row.people.toLocaleString()}</td>
        <td className="px-4 py-2.5 text-right tabular-nums font-medium text-muted">{continuedLabel(row.continued)}</td>
        {showDrop && (
          <td className="px-4 py-2.5 text-right tabular-nums">
            {row.dropToNext !== null && row.dropToNext !== undefined ? (
              <span className={row.dropToNext >= 15 ? "font-bold text-rose-600" : row.dropToNext > 0 ? "text-muted" : "text-emerald-600"}>
                {row.dropToNext > 0 ? `-${row.dropToNext}%` : "0%"}
              </span>
            ) : (
              <span className="text-muted">—</span>
            )}
          </td>
        )}
      </tr>
    );
    if (stepSplit) {
      return [
        main,
        <tr key={`${row.id}-split`} className="border-t border-line/70 bg-surface-2/20">
          <td className="p-3 sm:p-4" colSpan={showDrop ? 4 : 3}>
            <SplitComparisonCard
              report={stepSplit.report}
              config={stepSplit.config}
              fairToggle={stepSplit.fairToggle}
              showScopeNote={stepSplit.showScopeNote}
              experiment={stepSplit.experiment}
            />
          </td>
        </tr>,
      ];
    }
    if (!isSplitHalf || !halfSplit) return [main];
    return [
      main,
      <tr key={`${row.id}-split`} className="border-t border-line/70 bg-surface-2/20">
        <td className="p-3 sm:p-4" colSpan={showDrop ? 4 : 3}>
          <SplitComparisonCard report={halfSplit} fairToggle={fairToggle} showScopeNote={showHalfScopeNote} />
        </td>
      </tr>,
    ];
  });
}

function CheckoutForm({ report }: { report: CheckoutFormReport }) {
  const maxBucketCount = Math.max(1, ...report.buckets.map((b) => b.people));
  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Сколько времени провели на чекауте</h2>
          <p className="mt-0.5 text-xs text-muted">
            Сколько юзеры держат открытым окно оплаты Stripe, прежде чем закончить или уйти.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-brand/10 px-4 py-2 text-brand">
          <div className="text-[11px] font-bold uppercase tracking-wider text-brand/80">В среднем</div>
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
                  <strong className="text-ink">{b.people.toLocaleString()}</strong> чел. (доля {continuedLabel(b.continued)})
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
  if (rest === 0) return <><strong>Все {clicked} оплатили.</strong> После кнопки Pay никто не отвалился.</>;

  const worst = outcomes
    .filter((o) => o.id !== "paid" && o.people > 0)
    .sort((a, b) => b.people - a.people)[0];

  const tail: Record<string, string> = {
    declined: "это проблема карты или банка, а не цены.",
    blocked: "их остановила форма карты до вызова Stripe.",
    unsettled: "Stripe сообщил об успехе, но списание так и не пришло — проверьте доставку webhook.",
    error: "Stripe не смог завершить списание — смотрите ошибки загрузки ниже.",
    threeds: "им показали проверку 3D Secure, и они её не закончили.",
    nosignal: "скорее всего, они закрыли вкладку до подтверждения банка.",
  };

  return (
    <>
      <strong>Оплатили {paid} из {clicked}.</strong>{" "}
      {worst.id === "nosignal"
        ? `Ещё ${rest} не оставили следа после Pay — ${tail.nosignal}`
        : `Большая часть остальных: ${worst.label} (${worst.people}) — ${tail[worst.id]}`}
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
          <span className="eyebrow text-brand">После кнопки Pay</span>
          <h3 className="mt-1 text-sm font-extrabold text-ink">Что произошло после Pay</h3>
          <p className="mt-0.5 text-xs text-muted">Все, кто нажал Pay, по тому, что было дальше. Каждый посетитель считается один раз.</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black tracking-tight text-ink tabular-nums">{report.clicked.toLocaleString()}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">нажали Pay</div>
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

const METHOD_LABELS: Record<string, string> = { card: "Карта", apple: "Apple Pay", google: "Google Pay", wallet: "Кошелёк" };

const OUTCOME_LABELS: Record<string, string> = {
  declined: "Отказ",
  blocked: "Блок формы",
  unsettled: "Списание не прошло",
  error: "Ошибка оплаты",
  threeds: "Бросили 3DS",
  nosignal: "Нет сигнала",
};

const utcTime = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

/** One row per visitor who pressed Pay and never paid: what they used, what broke, and the full step trail. */
function PayFailuresPanel({ failures, clicked }: { failures: FailuresReport; clicked: number }) {
  if (clicked === 0) return null;
  if (failures.total === 0) {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center">
        <p className="text-xs font-semibold text-emerald-700">Все {clicked}, кто нажал Pay, оплатили. Разбирать нечего.</p>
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
            <span className="eyebrow text-rose-600">Разбор сбоев</span>
            <h3 className="mt-1 text-sm font-extrabold text-ink">Кто нажал Pay и не оплатил</h3>
            <p className="mt-0.5 text-xs text-muted">
              Каждый, кто нажал Pay и не оплатил: способ, исход и точный след ошибки, сначала новые.
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black tracking-tight text-rose-600 tabular-nums">{failures.total.toLocaleString()}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">неудачные попытки оплаты</div>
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
                    шагов оплаты: {row.steps.length}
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
            Показано {failures.shown} из {failures.total}, кто нажал Pay и не оплатил (сначала новые).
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
      label: "Открыли карту",
      value: report.openedCard.toLocaleString(),
      sub: "Форма Stripe открылась",
      color: "text-ink",
    },
    {
      label: "Форма загрузилась",
      value: readyStep ? readyStep.people.toLocaleString() : "—",
      sub: readyStep ? `охват ${continuedLabel(readyStep.overallRate)}` : "Ждём данные",
      color: "text-ink",
    },
    {
      label: "Нажатия Pay",
      value: submitStep ? submitStep.people.toLocaleString() : "—",
      sub: submitStep ? `охват ${continuedLabel(submitStep.overallRate)}` : "Ждём данные",
      color: "text-brand",
    },
    {
      label: "Конверсия карты",
      value: paidStep ? paidStep.people.toLocaleString() : "—",
      sub: paidStep ? `конверсия ${continuedLabel(paidStep.overallRate)}` : "Ждём данные",
      color: "text-emerald-600",
    },
  ];

  return (
    <div className="card p-4 sm:p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-brand">Разбор</span>
            {report.isAwaitingData ? (
              <span className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                Телеметрия включена
              </span>
            ) : (
              <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                Синхронная когорта
              </span>
            )}
            {report.legacyExcluded > 0 && (
              <span className="rounded bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted" title="Сессии до запуска телеметрии не записывали загрузку и действия и исключены, чтобы доли оставались точными">
                исключено более ранних визитов: {report.legacyExcluded}
              </span>
            )}
            {report.loadErrors > 0 && (
              <span className="rounded bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                ошибок загрузки Stripe: {report.loadErrors}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-xl font-extrabold text-ink">Микроворонка оплаты картой и уходы</h2>
          <p className="mt-0.5 text-xs text-muted max-w-2xl">
            Пошаговый разбор формы оплаты картой: где люди сомневаются, ошибаются во вводе или отказываются платить.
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
          <h3 className="text-base font-extrabold text-ink">Телеметрия карты включена и синхронизирована</h3>
          <p className="text-xs text-muted max-w-lg mx-auto leading-relaxed">
            Новый учёт жизненного цикла карты работает. Чтобы доли оттока не врали, {report.legacyExcluded > 0 ? `${report.legacyExcluded} более ранних сессий оплаты до обновления исключены` : "более ранние сессии до обновления исключены"}, потому что они не записывали загрузку формы и состояние полей.
          </p>
          <p className="text-xs font-semibold text-brand">
            Как только новые посетители откроют форму карты на этой сборке, здесь появится полная синхронная микроворонка.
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
                <span>Главная утечка: −{report.biggestDrop.dropPercent}% между «{report.biggestDrop.fromStep}» и «{report.biggestDrop.toStep}»</span>
              </div>
              <p className="mt-1 text-muted pl-6">{report.biggestDrop.insight}</p>
            </div>
          )}

          {report.accordionWithoutForm > 0 && (
            <div className="rounded-2xl border border-line bg-surface-2/40 p-4 text-xs text-muted">
              {report.accordionWithoutForm === 1 ? "1 посетитель" : `${report.accordionWithoutForm} посетителей`} раскрыли строку карты до того, как у оплаты появилась сессия Stripe. Эти визиты не входят в 7 шагов: поля на экране были заглушками, и нажатие Pay там не считается нажатием Pay. Stripe не записал ошибку загрузки, потому что элемент так и не создавался.
            </div>
          )}

          {/* Spacious Horizontal Micro-Funnel Pipeline */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">Ход микроворонки</div>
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
                                Отток −{st.dropFromPrev}%
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted mt-0.5">{st.sublabel}</p>
                        </div>
                      </div>

                      {/* Center: Wide Progress Bar */}
                      <div className="md:flex-1 md:px-6">
                        <div className="flex items-center justify-between text-[11px] font-medium text-muted mb-1.5">
                          <span>Охват открывших карту</span>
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
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted">Переход</div>
                            <div className="text-xs font-bold text-ink tabular-nums">{st.conversionFromPrev}% к след. шагу</div>
                          </div>
                        ) : (
                          <div className="text-left md:text-right">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted">База</div>
                            <div className="text-xs font-bold text-ink">100% база</div>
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
              <h3 className="font-bold text-ink text-sm">Ошибки проверки формы</h3>
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                случаев: {report.validationErrors.reduce((sum, v) => sum + v.people, 0).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Ошибки и незаполненные поля до отправки.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {report.validationErrors.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">В этом периоде ошибок проверки нет.</p>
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
              <h3 className="font-bold text-ink text-sm">Отказы банка и процессора</h3>
              <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                отказов: {report.declineReasons.reduce((sum, d) => sum + d.people, 0).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Коды отказа от банков-эмитентов, проверок 3D Secure и антифрода.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {report.declineReasons.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">В этом периоде отказов оплаты нет.</p>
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
        <h2 className="text-xl font-extrabold text-ink">Способы оплаты и проблемы</h2>
        <p className="mt-1 text-xs text-muted">
          Как выбирают способ, сколько списаний Stripe прошло и какова доля отказов.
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
                    Отказы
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

function stepRate(part: number, whole: number): number | null {
  return whole > 0 ? (part / whole) * 100 : null;
}

function StepCountCell({
  value,
  prev,
  emphasize = false,
  isWinningRate = false,
}: {
  value: number;
  prev?: number;
  emphasize?: boolean;
  isWinningRate?: boolean;
}) {
  const rate = prev !== undefined ? stepRate(value, prev) : null;
  return (
    <td className={`px-4 py-3 text-right tabular-nums ${emphasize ? "font-extrabold text-ink" : ""}`}>
      <div>{value.toLocaleString()}</div>
      {prev !== undefined && (
        <div
          className={`text-[11px] ${
            isWinningRate
              ? "font-bold text-emerald-700 dark:text-emerald-300"
              : "font-medium text-muted"
          }`}
        >
          {continuedLabel(rate)}
        </div>
      )}
    </td>
  );
}

/** Returns the index of the single clear winner between rows, or null on missing values / displayed ties. */
function pickWinnerIndex(values: (number | null)[], mode: "max" | "min" = "max", precision = 100): number | null {
  if (values.length < 2 || values.some((v) => v === null)) return null;
  const rounded = values.map((v) => Math.round((v as number) * precision));
  const best = mode === "max" ? Math.max(...rounded) : Math.min(...rounded);
  const winners = rounded.flatMap((v, i) => (v === best ? [i] : []));
  return winners.length === 1 ? winners[0]! : null;
}

function FlowComparisonTable({
  comparison,
  activeFlow,
  experiment,
  guardrails,
  fairToggle,
  parallelStepNote,
}: {
  comparison: FlowComparisonRow[];
  activeFlow: string;
  experiment?: ExperimentView | null;
  guardrails?: Record<string, VariantGuardrails> | null;
  fairToggle?: FairToggle | null;
  parallelStepNote?: string | null;
}) {
  // The split test only targets /test (original vs new); never mix /quiz or other flows in here.
  const rows = comparison.filter((row) => row.flowId === "default" || row.flowId === TEST_SPLIT_VARIANT);
  const cfg = experimentTableConfig(ACTIVE_TEST_EXPERIMENT);
  const denomFor = (row: FlowComparisonRow) => (cfg.isOfferTest ? row.fromStepCount : row.visitors);
  const primaryRates = rows.map((row) => stepRate(row.boughtTrial, denomFor(row)));
  const clickRates = rows.map((row) => (cfg.clickRateLabel ? stepRate(row.clickedPayment, row.fromStepCount) : null));
  const primaryWinner = pickWinnerIndex(primaryRates);
  const clickWinner = cfg.clickRateLabel ? pickWinnerIndex(clickRates) : null;
  const stepWinners = {
    quiz: pickWinnerIndex(rows.map((r) => stepRate(r.completedQuiz, r.visitors))),
    email: pickWinnerIndex(rows.map((r) => stepRate(r.emailLeads, r.completedQuiz))),
    offer: pickWinnerIndex(rows.map((r) => stepRate(r.sawOffer, r.emailLeads))),
    opened: pickWinnerIndex(rows.map((r) => stepRate(r.openedPayment, cfg.showOfferColumn ? r.sawOffer : r.emailLeads))),
    clicked: pickWinnerIndex(rows.map((r) => stepRate(r.clickedPayment, r.openedPayment))),
    trial: pickWinnerIndex(rows.map((r) => stepRate(r.boughtTrial, r.clickedPayment))),
  };
  const bestRate = Math.max(...primaryRates.map((r) => r ?? 0));
  const visitorsTotal = rows.reduce((sum, row) => sum + row.visitors, 0);
  const skippedCurrencies = guardrails
    ? [...new Set(rows.flatMap((row) => guardrails[row.flowId]?.skippedCurrencies ?? []))].sort()
    : [];
  const guardrailRows = rows.map((row) => guardrails?.[row.flowId] ?? null);
  const guardrailWinners = {
    upsell: pickWinnerIndex(guardrailRows.map((g) => g?.upsellTakeRate ?? null)),
    refund: pickWinnerIndex(guardrailRows.map((g) => g?.trialRefundRate ?? null), "min"),
    cancel: pickWinnerIndex(guardrailRows.map((g) => g?.trialCancelRate ?? null), "min"),
    renewal: pickWinnerIndex(guardrailRows.map((g) => (g && g.renewal.matured > 0 ? g.renewal.rate : null))),
    revPer: pickWinnerIndex(
      rows.map((row, idx) => {
        const g = guardrailRows[idx];
        const denom = denomFor(row);
        return g && denom > 0 ? Math.round(g.cohortRevenueUsdCents / denom) : null;
      }),
      "max",
      1,
    ),
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-surface-2/30 px-5 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted">
            Сплит-тест /test: A против B
          </h3>
          <p className="mt-1 text-xs text-muted">
            {ACTIVE_TEST_EXPERIMENT.summary}
          </p>
          {parallelStepNote && (
            <p className="mt-1 text-[11px] font-medium text-muted">
              {parallelStepNote}
            </p>
          )}
        </div>
        {fairToggle && (
          <div className="shrink-0">
            <FairStartButton toggle={fairToggle} />
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Вариант</th>
              <th className="px-4 py-3 text-right">Доля трафика</th>
              <th className="px-4 py-3 text-right">Посетители</th>
              <th className="px-4 py-3 text-right">Прошли квиз</th>
              <th className="px-4 py-3 text-right">Указали почту</th>
              {cfg.showOfferColumn && <th className="px-4 py-3 text-right">Увидели оффер</th>}
              <th className="px-4 py-3 text-right">Увидели способы оплаты</th>
              <th className="px-4 py-3 text-right">Кликнули по способу оплаты</th>
              {cfg.clickRateLabel && <th className="px-4 py-3 text-right">{cfg.clickRateLabel}</th>}
              <th className="px-4 py-3 text-right">Купили триал</th>
              <th className="px-4 py-3 text-right">{cfg.conversionLabel}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const primaryRate = primaryRates[idx] ?? null;
              const isBest = bestRate > 0 && primaryRate === bestRate && rows.length > 1;
              const isActive = row.flowId === activeFlow;
              const trafficShare = visitorsTotal > 0 ? (row.visitors / visitorsTotal) * 100 : null;
              const variantLabel = row.flowId === "default" ? "A · original" : row.flowId === TEST_SPLIT_VARIANT ? "B · new" : row.name;
              const clickRate = clickRates[idx] ?? null;
              const isClickWin = clickWinner === idx;
              const isPrimaryWin = primaryWinner === idx;
              return (
                <tr
                  key={row.flowId}
                  className={`border-t border-line transition-colors ${
                    isActive ? "bg-brand/5 font-semibold" : "hover:bg-surface-2/40"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink">{variantLabel}</span>
                      {isBest && (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
                          Лучший
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted">{row.flowId === ACTIVE_TEST_EXPERIMENT.variantA ? ACTIVE_TEST_EXPERIMENT.descA : row.flowId === ACTIVE_TEST_EXPERIMENT.variantB ? ACTIVE_TEST_EXPERIMENT.descB : row.flowId === "quiz" ? "/quiz" : row.flowId}</div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{continuedLabel(trafficShare)}</td>
                  <StepCountCell value={row.visitors} />
                  <StepCountCell value={row.completedQuiz} prev={row.visitors} isWinningRate={stepWinners.quiz === idx} />
                  <StepCountCell value={row.emailLeads} prev={row.completedQuiz} isWinningRate={stepWinners.email === idx} />
                  {cfg.showOfferColumn && (
                    <StepCountCell value={row.sawOffer} prev={row.emailLeads} isWinningRate={stepWinners.offer === idx} />
                  )}
                  <StepCountCell
                    value={row.openedPayment}
                    prev={cfg.showOfferColumn ? row.sawOffer : row.emailLeads}
                    isWinningRate={stepWinners.opened === idx}
                  />
                  <StepCountCell value={row.clickedPayment} prev={row.openedPayment} isWinningRate={stepWinners.clicked === idx} />
                  {cfg.clickRateLabel && (
                    <td
                      className={`px-4 py-3 text-right tabular-nums ${
                        isClickWin
                          ? "bg-emerald-500/10 font-extrabold text-emerald-700 dark:text-emerald-300"
                          : "font-semibold text-ink"
                      }`}
                    >
                      {continuedLabel(clickRate)}
                    </td>
                  )}
                  <StepCountCell value={row.boughtTrial} prev={row.clickedPayment} emphasize isWinningRate={stepWinners.trial === idx} />
                  <td
                    className={`px-4 py-3 text-right tabular-nums font-extrabold ${
                      isPrimaryWin
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "text-brand"
                    }`}
                  >
                    {continuedLabel(primaryRate)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {guardrails && (
        <details className="group border-t border-line bg-surface-2/15">
          <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-5 py-2.5 transition hover:bg-surface-2/40 [&::-webkit-details-marker]:hidden">
            <div className="flex items-center gap-2">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted transition-transform group-open:rotate-90">
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                Качество и деньги (когорта)
              </h4>
            </div>
            <span className="hidden text-[11px] text-muted sm:inline">
              Апселы, возвраты, отмены, продления, выручка
            </span>
          </summary>
          <div className="border-t border-line/70 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-2.5">Вариант</th>
                  <th className="px-4 py-2.5 text-right">Апселы</th>
                  <th className="px-4 py-2.5 text-right">Возвраты триала</th>
                  <th className="px-4 py-2.5 text-right">Отмены</th>
                  <th className="px-4 py-2.5 text-right">Продления</th>
                  <th className="px-4 py-2.5 text-right">{cfg.revenuePerLabel}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const g = guardrailRows[idx];
                  if (!g) return null;
                  const variantLabel = row.flowId === "default" ? "A · original" : row.flowId === TEST_SPLIT_VARIANT ? "B · new" : row.name;
                  const denom = denomFor(row);
                  const revPerViewer = denom > 0 ? Math.round(g.cohortRevenueUsdCents / denom) : null;
                  const isActive = row.flowId === activeFlow;
                  const winCell = (won: boolean) => (won ? "bg-emerald-500/10" : "");
                  const winText = (won: boolean) => (won ? "text-emerald-700 dark:text-emerald-300" : "text-ink");
                  return (
                    <tr
                      key={`${row.flowId}-guardrails`}
                      className={`border-t border-line/70 ${isActive ? "bg-brand/5" : "hover:bg-surface-2/40"}`}
                    >
                      <td className="px-4 py-2.5 font-bold text-ink">{variantLabel}</td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${winCell(guardrailWinners.upsell === idx)}`}>
                        <div className={`font-semibold ${winText(guardrailWinners.upsell === idx)}`}>{g.upsellCount.toLocaleString()}</div>
                        <div className={`text-[11px] font-medium ${guardrailWinners.upsell === idx ? "text-emerald-700 dark:text-emerald-300" : "text-muted"}`}>
                          {continuedLabel(g.upsellTakeRate)}
                        </div>
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${winCell(guardrailWinners.refund === idx)}`}>
                        <div className={`font-semibold ${winText(guardrailWinners.refund === idx)}`}>{g.trialRefundedCount.toLocaleString()}</div>
                        <div className={`text-[11px] font-medium ${guardrailWinners.refund === idx ? "text-emerald-700 dark:text-emerald-300" : "text-muted"}`}>
                          {continuedLabel(g.trialRefundRate)}
                        </div>
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${winCell(guardrailWinners.cancel === idx)}`}>
                        <div className={`font-semibold ${winText(guardrailWinners.cancel === idx)}`}>{g.trialCanceledCount.toLocaleString()}</div>
                        <div className={`text-[11px] font-medium ${guardrailWinners.cancel === idx ? "text-emerald-700 dark:text-emerald-300" : "text-muted"}`}>
                          {continuedLabel(g.trialCancelRate)}
                        </div>
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${winCell(guardrailWinners.renewal === idx)}`}>
                        <div className={`font-semibold ${winText(guardrailWinners.renewal === idx)}`}>{continuedLabel(g.renewal.rate)}</div>
                        <div className="text-[11px] font-medium text-muted">
                          {g.renewal.matured === 0
                            ? "ещё не созрели"
                            : `${g.renewal.converted.toLocaleString()} из ${g.renewal.matured.toLocaleString()}`}
                        </div>
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${winCell(guardrailWinners.revPer === idx)}`}>
                        <div className={`font-extrabold ${winText(guardrailWinners.revPer === idx)}`}>{revPerViewer === null ? "—" : usd(revPerViewer)}</div>
                        <div className="text-[11px] font-medium text-muted">всего {usd(g.cohortRevenueUsdCents)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line/60 px-5 py-2 text-[11px] text-muted">
            Чекауты когорты за выбранный период (возвраты исключены из апселов и выручки; продления и отмены привязаны к тем же триалам).
            {skippedCurrencies.length > 0 ? ` Без курса USD: ${skippedCurrencies.join(", ")}.` : ""}
          </p>
        </details>
      )}
      {experiment && <ExperimentControl experiment={experiment} />}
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
      ? ` Пробных периодов, которые ещё должны продлиться: ${forecast.activeTrials.toLocaleString()}.`
      : "";
    return `Нужна доля продлений по созревшим пробным периодам в этом диапазоне.${waiting}`;
  }
  const count = `Ожидаемых продлений: ${expectedRenewals(forecast.expectedCount ?? 0)} из ${forecast.activeTrials.toLocaleString()} пробных периодов, которые ещё должны продлиться, по месячной цене.`;
  if (forecast.usdCents == null && forecast.skippedCurrencies.length) {
    return `${count} Нет прайса для ${forecast.skippedCurrencies.join(", ")}.`;
  }
  return count;
}

function RevenueSection({ report, ctx, rangeLabel, children }: { report: RevenueReport; ctx: DynamicsCtx; rangeLabel: string; children?: ReactNode }) {
  const rates = `Курс: ${report.usdPerEur} USD за EUR и ${report.usdPerJpy} USD за JPY.`;
  const skipped = report.skippedCurrencies.length
    ? ` Списания в ${report.skippedCurrencies.join(", ")} не вошли в итоги USD.`
    : "";
  const note = `${rates} Включены списания триалов, апселов и продлений. Возвращённые апселы и продления исключены.${skipped}`;

  const cards: DynamicsCard[] = [
    {
      id: "arppu",
      label: "ARPPU",
      value: report.arppuUsdCents == null ? "—" : usd(report.arppuUsdCents),
      sub: report.arppuUsdCents == null ? "Нет оплаченных списаний в известной валюте." : "Средняя выручка на платящего пользователя, в долларах США.",
      valueClass: "text-2xl text-ink",
    },
    {
      id: "payingUsers",
      label: "Кол-во платящих юзеров",
      value: report.payingUsers.toLocaleString(),
      sub: `Уникальные плательщики за выбранный период (${rangeLabel}), а не текущие активные юзеры.`,
      valueClass: "text-2xl text-ink",
    },
  ];

  const productCards: DynamicsCard[] = [
    { id: "trialCount", kind: "count", label: "Куплено триалов", value: report.trialCount.toLocaleString(), sub: chargedPriceLabel(report.trialPrices), valueClass: "text-2xl text-ink" },
    { id: "trialRevenue", label: "Выручка с триалов", value: usd(report.trialUsdCents), valueClass: "text-2xl text-ink" },
    { id: "upsellCount", kind: "count", label: "Куплено апселов", value: report.upsellCount.toLocaleString(), sub: chargedPriceLabel(report.upsellPrices), valueClass: "text-2xl text-ink" },
    { id: "reportRevenue", label: "Выручка с апселов", value: usd(report.reportUsdCents), valueClass: "text-2xl text-ink" },
    { id: "renewalCount", kind: "count", label: "Оплачено продлений", value: report.renewalsCount.toLocaleString(), sub: chargedPriceLabel(report.renewalPrices), valueClass: "text-2xl text-ink" },
    { id: "renewalRevenue", label: "Выручка продлений", value: usd(report.renewalUsdCents), valueClass: "text-2xl text-ink" },
  ];

  return (
    <div className="space-y-4">
      <DynamicsCards cards={cards} ctx={ctx} gridClass="grid grid-cols-1 gap-4 sm:grid-cols-2" />
      {children}
      <section aria-labelledby="trials-upsells-heading" className="card space-y-4 p-4 sm:p-5">
        <div>
          <h2 id="trials-upsells-heading" className="text-lg font-extrabold text-ink">Пробные периоды, upsell и продления</h2>
          <p className="mt-1 text-xs text-muted">Количество и цена, которая реально списалась. Выручка — итог в USD за этот период.</p>
        </div>
        <DynamicsCards cards={productCards} ctx={ctx} inset gridClass="grid grid-cols-2 gap-2 lg:grid-cols-3 sm:gap-3" />
      </section>
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}

function hourQuery(fromHour?: number, toHour?: number) {
  if (fromHour == null || toHour == null) return null;
  if (fromHour === 0 && toHour === 24) return null;
  return { fromHour, toHour };
}

type FairNav = {
  fair?: "b" | "q18";
  prevRange?: string;
  prevFrom?: string;
  prevTo?: string;
  prevFromHour?: number;
  prevToHour?: number;
};

function appendFairParams(p: URLSearchParams, fair?: FairNav) {
  if (!fair?.fair) return;
  p.set("fair", fair.fair);
  if (fair.prevRange) p.set("prevRange", fair.prevRange);
  if (fair.prevFrom) p.set("prevFrom", fair.prevFrom);
  if (fair.prevTo) p.set("prevTo", fair.prevTo);
  if (fair.prevFromHour != null) p.set("prevFromHour", String(fair.prevFromHour));
  if (fair.prevToHour != null) p.set("prevToHour", String(fair.prevToHour));
}

function buildNavUrl(params: {
  range?: string;
  flow?: string;
  from?: string;
  to?: string;
  fromHour?: number;
  toHour?: number;
  section?: "funnel" | "revenue" | "members";
  revenueMode?: "cash" | "cohort";
  country?: string;
} & FairNav) {
  const p = new URLSearchParams();
  if (params.range && params.range !== "all") p.set("range", params.range);
  if (params.flow && params.flow !== "all") p.set("flow", params.flow);
  if (params.country && params.country !== "all") p.set("country", params.country);
  if (params.section && params.section !== "funnel") p.set("section", params.section);
  if (params.section === "revenue" && params.revenueMode === "cohort") p.set("mode", "cohort");
  if (params.from) p.set("from", params.from);
  if (params.to) p.set("to", params.to);
  const hours = hourQuery(params.fromHour, params.toHour);
  if (hours) {
    p.set("fromHour", String(hours.fromHour));
    p.set("toHour", String(hours.toHour));
  }
  appendFairParams(p, params);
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
  fromHour,
  toHour,
  fairNav,
}: {
  diagnostics: CountryDiagnostics;
  activeCountry: string;
  activeFlow: string;
  section: "funnel" | "revenue";
  range?: string | null;
  from?: string;
  to?: string;
  fromHour?: number;
  toHour?: number;
  fairNav?: FairNav;
}) {
  const link = (country: string) =>
    buildNavUrl({ range: range ?? undefined, flow: activeFlow, from, to, fromHour, toHour, section, country, ...fairNav });

  if (diagnostics.allCountries.length === 0) {
    return (
      <div className="card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Диагностика по странам</h3>
        <p className="mt-2 text-xs text-muted">В этом периоде ещё нет трафика с определённой страной.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Comprehensive Country Performance Table */}
      <details open className="group card">
        <summary className="sticky top-0 z-20 flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-[28px] border-b border-line bg-surface-2/95 px-5 py-3 backdrop-blur-md select-none [&::-webkit-details-marker]:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-2 text-muted transition-transform group-open:rotate-90">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Разбивка по всем странам</h3>
              <p className="mt-0.5 text-xs text-muted">Воронка, апселы, продления и выручка по стране посетителя. Сортируйте по любой колонке, скачивайте CSV. «Детали» в колонке «Выручка» показывает её состав.</p>
            </div>
          </div>
          {activeCountry !== "all" && (
            <a href={link("all")} className="text-xs font-bold text-brand hover:underline">
              Показать все страны &rarr;
            </a>
          )}
        </summary>
        <div className="overflow-hidden rounded-b-[28px]">
          <CountryTable
            rows={diagnostics.allCountries}
            activeCountry={activeCountry}
            filterHrefs={Object.fromEntries(
              diagnostics.allCountries.map((r) => [r.country, link(r.country === activeCountry ? "all" : r.country)]),
            )}
          />
        </div>
      </details>
    </div>
  );
}

function AnalyticsHeader({
  section,
  revenueMode,
  activeFlow,
  activeCountry,
  availableCountries,
  flows,
  availableFlows,
  range,
  from,
  to,
  fromHour,
  toHour,
  fairNav,
  fromKey,
  toKey,
  displayLabel,
  isCustom,
  todayKey,
  yesterdayKey,
}: {
  section: "funnel" | "revenue" | "members";
  revenueMode: "cash" | "cohort";
  activeFlow: string;
  activeCountry: string;
  availableCountries: { code: string; name: string }[];
  flows: ReturnType<typeof getQuizFlows>;
  availableFlows: ReturnType<typeof getQuizFlows>[string][];
  range: FunnelRange | null;
  from?: string;
  to?: string;
  fromHour?: number;
  toHour?: number;
  fairNav?: FairNav;
  fromKey: string;
  toKey: string;
  displayLabel: string;
  isCustom: boolean;
  todayKey: string;
  yesterdayKey: string;
}) {
  const link = (
    flow: string,
    next: "funnel" | "revenue" | "members",
    country = activeCountry,
    nextMode: "cash" | "cohort" = next === "revenue" ? revenueMode : "cash",
  ) =>
    buildNavUrl({
      range: range ?? undefined,
      flow,
      from,
      to,
      fromHour,
      toHour,
      section: next,
      revenueMode: nextMode,
      country,
      ...fairNav,
    });
  const membersView = section === "members";
  const pill = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-bold transition ${active ? "bg-brand text-white font-extrabold shadow-sm" : "bg-surface-2 text-muted hover:text-ink"}`;

  return (
    <div className="card p-4 sm:p-6 space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">Аналитика</span>
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-bold text-muted" title="Все даты и метрики считаются в UTC+3">
              UTC+3
            </span>
            <div className="flex items-center rounded-xl bg-surface-2 p-1 gap-1">
              <a href={link(activeFlow, "funnel")} className={pill(section === "funnel")}>
                Воронка
              </a>
              <a href={link(activeFlow, "revenue")} className={pill(section === "revenue")}>
                Выручка
              </a>
              <a href={link(activeFlow, "members")} className={pill(section === "members")}>
                Юзеры
              </a>
              <a href="/funnel/predicts" className={pill(false)}>
                Предикты
              </a>
            </div>
            {activeFlow === "quiz" && (
              <span className="rounded-full bg-brand/10 border border-brand/20 px-2.5 py-0.5 text-xs font-bold text-brand">
                /quiz
              </span>
            )}
            {(activeFlow === TEST_ANALYTICS_FLOW || activeFlow === "default" || activeFlow === TEST_SPLIT_VARIANT) && (
              <span className="rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-600">
                {analyticsFlowLabel(activeFlow, flows)}
              </span>
            )}
            {activeFlow !== "all" && activeFlow !== "quiz" && activeFlow !== TEST_ANALYTICS_FLOW && activeFlow !== "default" && activeFlow !== TEST_SPLIT_VARIANT && (
              <span className="rounded-full bg-surface-3 px-2.5 py-0.5 text-xs font-bold text-muted">
                {flows[activeFlow]?.name ?? activeFlow}
              </span>
            )}
            {activeCountry !== "all" && (
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                <span>Гео: {activeCountry}</span>
                <a href={link(activeFlow, section, "all")} className="hover:text-emerald-800" title="Сбросить фильтр страны">✕</a>
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-black text-ink md:text-3xl">
            {membersView
              ? activeFlow === "all"
                ? "Юзеры"
                : `Юзеры: ${analyticsFlowLabel(activeFlow, flows)}`
              : section === "revenue" && revenueMode === "cohort"
              ? activeFlow === "all"
                ? `Когортная выручка${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
                : `Когортная выручка: ${analyticsFlowLabel(activeFlow, flows)}${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
              : activeFlow === "all"
              ? section === "revenue"
                ? `Выручка${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
                : `Воронка IQ квиза${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
              : section === "revenue"
              ? `Выручка: ${analyticsFlowLabel(activeFlow, flows)}${activeCountry !== "all" ? ` (${activeCountry})` : ""}`
              : `Воронка квиза: ${analyticsFlowLabel(activeFlow, flows)}${activeCountry !== "all" ? ` (${activeCountry})` : ""}`}
          </h1>
          {/*<p className="mt-1 text-xs text-muted max-w-xl">*/}
          {/*  {membersView*/}
          {/*    ? "Как платящие юзеры пользуются платформой: активность, время, мёртвые аккаунты и уровни."*/}
          {/*    : activeFlow === "quiz"*/}
          {/*    ? "Все метрики воронки и выручки только для посетителей, которые зашли через /quiz."*/}
          {/*    : section === "revenue"*/}
          {/*    ? "Средняя выручка на платящего клиента, в долларах США."*/}
          {/*    : "Путь клиента от лендинга квиза до входа участника."}*/}
          {/*</p>*/}
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {!membersView && (
            <CountryPicker
              activeCountry={activeCountry}
              activeFlow={activeFlow}
              section={section}
              revenueMode={revenueMode}
              range={range}
              from={from}
              to={to}
              fromHour={fromHour}
              toHour={toHour}
              fairNav={fairNav}
              availableCountries={availableCountries}
            />
          )}
          <ThemeToggle />
        </div>
      </div>

      {/* Traffic Source Segmentation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted mr-1">Трафик:</span>
          <a
            href={link("all", section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === "all"
                ? "bg-ink text-surface shadow-sm"
                : "bg-surface-2 text-muted hover:text-ink hover:bg-surface-3"
            }`}
          >
            Весь трафик
          </a>
          <a
            href={link(TEST_ANALYTICS_FLOW, section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === TEST_ANALYTICS_FLOW
                ? "bg-purple-600 text-white font-extrabold shadow-sm ring-2 ring-purple-600/30"
                : "bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
            }`}
          >
            <span className={`inline-block h-2 w-2 rounded-full mr-1.5 ${activeFlow === TEST_ANALYTICS_FLOW ? "bg-white" : "bg-purple-600"}`} />
            /test
          </a>
          <a
            href={link("default", section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === "default"
                ? "bg-purple-600 text-white font-extrabold shadow-sm ring-2 ring-purple-600/30"
                : "bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
            }`}
          >
            /test original
          </a>
          <a
            href={link(TEST_SPLIT_VARIANT, section)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeFlow === TEST_SPLIT_VARIANT
                ? "bg-purple-600 text-white font-extrabold shadow-sm ring-2 ring-purple-600/30"
                : "bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
            }`}
          >
            /test new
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
            .filter((f) => f.id !== "quiz" && f.id !== "half_v2" && !(TEST_SPLIT_FLOWS as readonly string[]).includes(f.id))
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
        {section === "revenue" && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Режим:</span>
            <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label="Режим расчёта выручки">
              <a
                href={link(activeFlow, "revenue", activeCountry, "cash")}
                aria-current={revenueMode === "cash" ? "true" : undefined}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                  revenueMode === "cash"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                Обычная выручка
              </a>
              <a
                href={link(activeFlow, "revenue", activeCountry, "cohort")}
                aria-current={revenueMode === "cohort" ? "true" : undefined}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                  revenueMode === "cohort"
                    ? "bg-brand text-white font-extrabold shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                Когортная выручка
              </a>
            </div>
          </div>
        )}
      </div>

      {/*{!membersView && activeFlow === "quiz" && (*/}
      {/*  <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">*/}
      {/*    <div className="flex items-center gap-2">*/}
      {/*      <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />*/}
      {/*      <span className="font-bold text-brand">/quiz включён:</span>*/}
      {/*      <span className="text-muted">Показана статистика только тех, кто вошёл через воронку /quiz.</span>*/}
      {/*    </div>*/}
      {/*    <a href={link("all", section)} className="font-semibold text-brand hover:underline">*/}
      {/*      Весь трафик &rarr;*/}
      {/*    </a>*/}
      {/*  </div>*/}
      {/*)}*/}

      <div className="border-t border-line pt-4">
        <DateRangeFilter
          currentRange={range}
          fromKey={fromKey}
          toKey={toKey}
          activeFlow={activeFlow}
          activeCountry={activeCountry}
          section={section}
          revenueMode={revenueMode}
          displayLabel={displayLabel}
          isCustom={isCustom}
          todayKey={todayKey}
          yesterdayKey={yesterdayKey}
          fromHour={fromHour ?? 0}
          toHour={toHour ?? 24}
        />
      </div>
    </div>
  );
}

export default async function FunnelPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    error?: string;
    from?: string;
    to?: string;
    fromHour?: string;
    toHour?: string;
    flow?: string;
    section?: string;
    mode?: string;
    country?: string;
    fair?: string;
    prevRange?: string;
    prevFrom?: string;
    prevTo?: string;
    prevFromHour?: string;
    prevToHour?: string;
  }>;
}) {
  const sp = await searchParams;
  if (!(await hasFunnelAccess())) {
    return (
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <form action={unlockFunnel} className="card w-full max-w-sm space-y-4 p-6">
          <h1 className="text-xl font-extrabold">Аналитика</h1>
          <p className="text-sm text-muted">Введите пароль, чтобы войти</p>
          {sp.error && <p className="text-sm font-semibold text-red-700">Пароль неверный.</p>}
          <input
            name="secret"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
            aria-label="Пароль аналитики"
          />
          <button className="btn btn-primary btn-block">Открыть</button>
        </form>
      </main>
    );
  }

  const flows = getQuizFlows();
  const availableFlows = Object.values(flows);
  const requestedFlow = sp.flow && isAnalyticsFlowParam(sp.flow) ? sp.flow : "all";
  const activeFlow = requestedFlow === "all" ? "all" : normalizeAnalyticsFlow(requestedFlow);

  const availableCountries = cachedReport("availableCountries", getAvailableCountries);
  const requestedCountry = sp.country?.toUpperCase();
  const activeCountry = requestedCountry && availableCountries.some((c) => c.code.toUpperCase() === requestedCountry)
    ? requestedCountry
    : "all";
  const selectedCountry = activeCountry === "all" ? null : activeCountry;

  const requestedBounds = resolveDateBounds({ range: sp.range, from: sp.from, to: sp.to, fromHour: sp.fromHour, toHour: sp.toHour });
  const bStart = firstSplitVisitStart();
  const q18Start = firstStepVisitStart(STEP_Q18_EXPERIMENT.variantB);
  const fairKey: "b" | "q18" | null =
    sp.fair === "q18" && q18Start ? "q18" : sp.fair === "b" && bStart ? "b" : null;
  const activeFairStart = fairKey === "q18" ? q18Start : fairKey === "b" ? bStart : null;
  const fairActive = Boolean(fairKey && activeFairStart);
  const fairEndKeyFor = (start: SplitVisitStart | null) =>
    requestedBounds.toKey && start && start.fromKey > requestedBounds.toKey
      ? requestedBounds.todayKey
      : (requestedBounds.toKey || requestedBounds.todayKey);
  const fairEndHourFor = (start: SplitVisitStart | null) =>
    requestedBounds.range === "all" || !requestedBounds.toKey || (start && requestedBounds.toKey && start.fromKey > requestedBounds.toKey)
      ? 24
      : requestedBounds.toHour;
  const dateBounds = fairActive && activeFairStart
    ? resolveDateBounds({
        from: activeFairStart.fromKey,
        to: fairEndKeyFor(activeFairStart),
        fromHour: String(activeFairStart.fromHour),
        toHour: String(fairEndHourFor(activeFairStart)),
      })
    : requestedBounds;
  const { since, until, range, fromKey, toKey, todayKey, yesterdayKey, displayLabel, isCustom, fromHour, toHour } = dateBounds;
  const navFrom = isCustom ? fromKey : undefined;
  const navTo = isCustom ? toKey : undefined;
  const navFromHour = isCustom ? fromHour : undefined;
  const navToHour = isCustom ? toHour : undefined;
  const parsePrevHour = (value: string | undefined, fallback: number) => {
    const hour = Number(value);
    return Number.isInteger(hour) ? hour : fallback;
  };
  const fairNav: FairNav | undefined = fairActive && fairKey
    ? {
        fair: fairKey,
        prevRange: sp.prevRange,
        prevFrom: sp.prevFrom,
        prevTo: sp.prevTo,
        prevFromHour: sp.prevFromHour != null ? parsePrevHour(sp.prevFromHour, 0) : undefined,
        prevToHour: sp.prevToHour != null ? parsePrevHour(sp.prevToHour, 24) : undefined,
      }
    : undefined;
  const section: "funnel" | "revenue" | "members" =
    sp.section === "revenue" || sp.section === "cohorts"
      ? "revenue"
      : sp.section === "members"
        ? "members"
        : "funnel";
  const revenueMode: "cash" | "cohort" =
    sp.section === "cohorts" || (section === "revenue" && sp.mode === "cohort") ? "cohort" : "cash";
  const buildFairToggle = (key: "b" | "q18", start: SplitVisitStart | null): FairToggle => {
    const isActive = fairKey === key && Boolean(start);
    const href = isActive
      ? buildNavUrl({
          range: sp.prevRange,
          flow: activeFlow,
          from: sp.prevFrom,
          to: sp.prevTo,
          fromHour: fairNav?.prevFromHour,
          toHour: fairNav?.prevToHour,
          section,
          revenueMode,
          country: activeCountry,
        })
      : start
        ? buildNavUrl({
            flow: activeFlow,
            from: start.fromKey,
            to: fairEndKeyFor(start),
            fromHour: start.fromHour,
            toHour: fairEndHourFor(start),
            section,
            revenueMode,
            country: activeCountry,
            fair: key,
            prevRange: fairNav ? fairNav.prevRange : requestedBounds.isCustom ? undefined : (requestedBounds.range ?? "all"),
            prevFrom: fairNav ? fairNav.prevFrom : requestedBounds.isCustom ? requestedBounds.fromKey : undefined,
            prevTo: fairNav ? fairNav.prevTo : requestedBounds.isCustom ? requestedBounds.toKey : undefined,
            prevFromHour: fairNav ? fairNav.prevFromHour : requestedBounds.isCustom ? requestedBounds.fromHour : undefined,
            prevToHour: fairNav ? fairNav.prevToHour : requestedBounds.isCustom ? requestedBounds.toHour : undefined,
          })
        : "";
    return {
      href,
      active: isActive,
      startLabel: start?.label ?? null,
      disabled: !start,
    };
  };
  const offerFairToggle = buildFairToggle("b", bStart);
  const q18FairToggle = buildFairToggle("q18", q18Start);
  const selectedFlowId = activeFlow === "all" ? null : activeFlow;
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
      revenueMode={revenueMode}
      activeFlow={activeFlow}
      activeCountry={activeCountry}
      availableCountries={availableCountries}
      flows={flows}
      availableFlows={availableFlows}
      range={range}
      from={navFrom}
      to={navTo}
      fromHour={navFromHour}
      toHour={navToHour}
      fairNav={fairNav}
      fromKey={fromKey}
      toKey={toKey}
      displayLabel={displayLabel}
      isCustom={isCustom}
      todayKey={todayKey}
      yesterdayKey={yesterdayKey}
    />
  );

  if (section === "revenue" && revenueMode === "cohort") {
    const loadCohortsBody = async () => {
      await Promise.resolve();
      const report = cachedReport(
        "cohortReport",
        () => cohortReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      return <CohortTable report={report} fromKey={fromKey} toKey={toKey} displayLabel={displayLabel} />;
    };
    return (
      <main className="mx-auto max-w-[1420px] px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 overflow-x-clip">
        {header}
        <Suspense fallback={<TabBodyFallback />}>
          <AsyncBody load={loadCohortsBody} />
        </Suspense>
      </main>
    );
  }

  if (section === "members") {
    const loadMembersBody = async () => {
      await Promise.resolve();
      const memberSeries = cachedReport("membersDynamics", () => membersDynamics(fromKey, toKey, selectedFlowId), fromKey, toKey, selectedFlowId);
      const memberPreview =
        sliceView(memberSeries, last7.fromKey, last7.toKey) ??
        cachedReport("membersDynamics", () => membersDynamics(last7.fromKey, last7.toKey, selectedFlowId), last7.fromKey, last7.toKey, selectedFlowId);
      const overview = cachedReport("membersOverview", () => membersOverview(since, until, selectedFlowId), since, until, selectedFlowId);
      const loadDead = async () => {
        await Promise.resolve();
        const dead = cachedReport("membersDead", () => membersDeadReport(undefined, selectedFlowId), selectedFlowId);
        return <MembersDeadSection dead={dead} />;
      };
      const loadLevels = async () => {
        await Promise.resolve();
        const levels = cachedReport("membersLevels", () => membersLevelsReport(selectedFlowId), selectedFlowId);
        return <MembersLevelsSection levels={levels.levels} activeMembers={levels.activeMembers} />;
      };
      return (
        <div className="space-y-6">
          <MembersOverviewSection overview={overview} dynamics={memberSeries} preview={memberPreview} rangeLabel={displayLabel} flowId={selectedFlowId} />
          <Suspense fallback={<SectionFallback />}>
            <AsyncBody load={loadDead} />
          </Suspense>
          <Suspense fallback={<SectionFallback />}>
            <AsyncBody load={loadLevels} />
          </Suspense>
        </div>
      );
    };
    return (
      <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-clip">
        {header}
        <Suspense fallback={<TabBodyFallback />}>
          <AsyncBody load={loadMembersBody} />
        </Suspense>
      </main>
    );
  }

  if (section === "revenue") {
    const loadRevenueBody = async () => {
      await Promise.resolve();
    const loadGeo = async () => {
      await Promise.resolve();
      const geoDiagnostics = cachedReport(
        "geoDiagnostics",
        () => countryDiagnosticsReport(since, until, selectedFlowId),
        since,
        until,
        selectedFlowId,
      );
      return (
        <GeoDiagnosticsSection
          diagnostics={geoDiagnostics}
          activeCountry={activeCountry}
          activeFlow={activeFlow}
          section="revenue"
          range={range}
          from={navFrom}
          to={navTo}
          fromHour={navFromHour}
          toHour={navToHour}
          fairNav={fairNav}
        />
      );
    };
    const revenue = cachedReport(
      "revenueReport",
      () => revenueReport(since, until, selectedFlowId, selectedCountry),
      since,
      until,
      selectedFlowId,
      selectedCountry,
    );
    const cohort = cachedReport(
      "trialRenewalReport",
      () => trialRenewalReport(since, until, selectedFlowId, selectedCountry),
      since,
      until,
      selectedFlowId,
      selectedCountry,
    );
    const forecast = cachedReport(
      "renewalForecastReport",
      () => renewalForecastReport(cohort.rate, selectedFlowId, selectedCountry),
      cohort.rate,
      selectedFlowId,
      selectedCountry,
    );
    const profitInput = {
      revenueUsdCents: revenue.revenueUsdCents,
      country: activeCountry,
      flow: activeFlow,
      fromKey,
      toKey,
      isAllTime: range === "all" && !isCustom,
    };
      return (
        <>
        <RevenueProfitCard {...profitInput} />
        <Suspense fallback={<SectionFallback />}>
          <AsyncBody load={loadGeo} />
        </Suspense>
        <MetaAdsSection activeFlow={activeFlow} selectedCountry={selectedCountry} dateBounds={dateBounds} />
        <RevenueSection report={revenue} ctx={dynamicsCtx} rangeLabel={displayLabel}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <MetricCard
              label="Конверсия из триала к первому реньювалу"
              value={continuedLabel(cohort.rate)}
              sub={
                cohort.matured === 0
                  ? "В этом периоде ни один пробный период ещё не закончился."
                  : `${cohort.converted.toLocaleString()} из ${cohort.matured.toLocaleString()} созревших пробных периодов оплатили первое продление.`
              }
            />
            <MetricCard
              label="Прогноз реньювалов"
              value={forecast.usdCents == null ? "—" : usd(forecast.usdCents)}
              sub={forecastSub(cohort, forecast)}
            />
          </div>
        </RevenueSection>
        <Suspense fallback={<StripeBalanceFallback />}>
          <StripeBalanceSection />
        </Suspense>
        </>
      );
    };
    return (
      <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-clip">
        {header}
        <Suspense fallback={<TabBodyFallback />}>
          <AsyncBody load={loadRevenueBody} />
        </Suspense>
      </main>
    );
  }

  const loadFunnelBody = async () => {
    await Promise.resolve();
    const comparison = cachedReport(
      "funnelComparisonReport",
      () => funnelComparisonReport(since, until, selectedCountry),
      since,
      until,
      selectedCountry,
    );
    const macro = cachedReport(
      "macroFunnelReport",
      () => macroFunnelReport(since, until, selectedFlowId, comparison, selectedCountry),
      since,
      until,
      selectedFlowId,
      selectedCountry,
    );

  const kpis: DynamicsCard[] = [
    {
      id: "visitors",
      label: "Всего посетителей",
      value: macro.visitors.toLocaleString(),
      sub:
        activeCountry !== "all"
          ? `Трафик ${activeCountry} (${activeFlow === "all" ? "все варианты" : analyticsFlowLabel(activeFlow, flows)})`
          : activeFlow === "all"
          ? "По всем вариантам квиза"
          : analyticsFlowLabel(activeFlow, flows),
      valueClass: "text-3xl text-ink",
    },
    {
      id: "completionRate",
      label: "Прохождение квиза",
      value: continuedLabel(macro.completionRate),
      // sub: `закончили вопросы: ${macro.completedQuiz.toLocaleString()}`,
      valueClass: "text-3xl text-ink",
    },
    {
      id: "trialConversionRate",
      label: "Конверсия в триал",
      value: continuedLabel(macro.trialConversionRate),
      sub: `покупателей: ${macro.boughtTrial.toLocaleString()} (нажали оплату: ${continuedLabel(macro.paymentClickRate)})`,
      valueClass: "text-3xl text-brand",
    },
    {
      id: "upsellTakeRate",
      label: "Конверсия в апсел",
      value: continuedLabel(macro.upsellTakeRate),
      sub: `купили из участников пробного периода: ${macro.boughtUpsell.toLocaleString()}`,
      valueClass: "text-3xl text-accent",
    },
  ];

    const loadSteps = async () => {
      await Promise.resolve();
      const rows = cachedReport(
        "funnelReport",
        () => funnelReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      const showSplit = activeFlow === TEST_ANALYTICS_FLOW || activeFlow === "all";
      const splitReport = showSplit
        ? cachedReport(
            `splitConversionReport:${ACTIVE_TEST_EXPERIMENT.id}`,
            () => splitConversionReport(since, until, selectedCountry, ACTIVE_TEST_EXPERIMENT),
            since,
            until,
            selectedCountry,
          )
        : null;
      const halfSplit = ACTIVE_TEST_EXPERIMENT.placement === "half" ? splitReport : null;
      const showOfferSplit = showSplit && ACTIVE_TEST_EXPERIMENT.placement === "post_quiz";
      const offerSplit = showOfferSplit ? splitReport : null;
      const q18Split = showSplit
        ? cachedReport(
            `stepSplitConversionReport:${STEP_Q18_EXPERIMENT.id}`,
            () => stepSplitConversionReport(since, until, selectedCountry, STEP_Q18_EXPERIMENT),
            since,
            until,
            selectedCountry,
          )
        : null;
      const q18Exp = showSplit ? getExperiment(STEP_Q18_EXPERIMENT.id) : null;
      const q18ExperimentView: ExperimentView | null = q18Exp
        ? {
            id: q18Exp.id,
            status: q18Exp.status,
            trafficB: q18Exp.trafficB,
            labelA: STEP_Q18_EXPERIMENT.labelA,
            labelB: STEP_Q18_EXPERIMENT.labelB,
            updatedAt: q18Exp.updatedAt ? q18Exp.updatedAt.toISOString() : null,
          }
        : null;
      const stepSplits: Record<string, StepSplitEntry> | undefined = q18Split
        ? {
            [STEP_Q18_EXPERIMENT.slotStep]: {
              report: q18Split,
              config: STEP_Q18_EXPERIMENT,
              fairToggle: q18FairToggle,
              showScopeNote: true,
              experiment: q18ExperimentView,
            },
          }
        : undefined;
      const postQuizA = showOfferSplit
        ? cachedReport(
            "funnelReport",
            () => funnelReport(since, until, ACTIVE_TEST_EXPERIMENT.variantA, selectedCountry),
            since,
            until,
            ACTIVE_TEST_EXPERIMENT.variantA,
            selectedCountry,
          ).filter((r) => AFTER_QUIZ_STEPS.includes(r.id))
        : [];
      const postQuizB = showOfferSplit
        ? cachedReport(
            "funnelReport",
            () => funnelReport(since, until, ACTIVE_TEST_EXPERIMENT.variantB, selectedCountry),
            since,
            until,
            ACTIVE_TEST_EXPERIMENT.variantB,
            selectedCountry,
          ).filter((r) => AFTER_QUIZ_STEPS.includes(r.id))
        : [];
      // Split steps into quiz questions and post-quiz lead/checkout steps
      const quizEndIndex = rows.findIndex((r) => AFTER_QUIZ_STEPS.includes(r.id));
      const questionRows = quizEndIndex === -1 ? rows : rows.slice(0, quizEndIndex);
      const postQuizRows = quizEndIndex === -1 ? [] : rows.slice(quizEndIndex);
      return (
        <>
      {/* Drop-Off Funnel: Quiz Questions first, then Results / Lead Capture / Monetization */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-ink">
              {activeFlow === "all" ? "Подробный отток по шагам" : `Подробные шаги: ${analyticsFlowLabel(activeFlow, flows)}`}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Удержание шага — доля от посетителей первого шага. «Ушли с шага» показывает, сколько посетителей покинули этот экран и не дошли до следующего.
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
                    Этапы воронки ({questionRows.length} этапов)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="hidden sm:inline font-medium text-muted">
                  начали: {questionRows[0]?.people.toLocaleString() ?? 0} → закончили: {questionRows[questionRows.length - 1]?.people.toLocaleString() ?? 0}
                </span>
                <span className="rounded-md bg-brand/10 px-2 py-0.5 font-bold text-brand">
                  прошли квиз: {continuedLabel(questionRows[questionRows.length - 1]?.continued ?? null)}
                </span>
              </div>
            </summary>
            <div className="border-t border-line overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="w-[52%] px-4 py-3">Этап</th>
                    <th className="px-4 py-3 text-right">Дошли</th>
                    <th className="px-4 py-3 text-right">Удержание</th>
                    <th className="px-4 py-3 text-right">Ушли с шага</th>
                  </tr>
                </thead>
                <tbody>
                  <StepRows
                    rows={questionRows}
                    halfSplit={halfSplit}
                    showHalfScopeNote={activeFlow === "all"}
                    fairToggle={halfSplit ? offerFairToggle : null}
                    stepSplits={stepSplits}
                  />
                </tbody>
              </table>
            </div>
          </details>
        )}

        {/* Results, Lead Capture & Monetization Steps */}
        {showOfferSplit && offerSplit ? (
          <div className="space-y-4">
            <SplitComparisonCard
              report={offerSplit}
              showScopeNote={activeFlow === "all"}
              fairToggle={offerFairToggle}
            />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {[
                { key: "default", badge: "A", title: "Финальные шаги · original", rows: postQuizA, badgeClass: "bg-brand/15 text-brand" },
                { key: TEST_SPLIT_VARIANT, badge: "B", title: "Финальные шаги · new", rows: postQuizB, badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
              ].map((panel) => (
                <div key={panel.key} className="card overflow-hidden min-w-0">
                  <div className="flex items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-3">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-black ${panel.badgeClass}`}>
                      {panel.badge}
                    </span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{panel.title}</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                        <tr>
                          <th className="w-[46%] px-3 py-3">Шаг воронки</th>
                          <th className="px-3 py-3 text-right">Дошли</th>
                          <th className="px-3 py-3 text-right">Удержание</th>
                          <th className="px-3 py-3 text-right">Ушли с шага</th>
                        </tr>
                      </thead>
                      <tbody>
                        <StepRows rows={panel.rows} />
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : postQuizRows.length > 0 && (
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-surface-2/40 px-5 py-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Финальные шаги</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="w-[52%] px-4 py-3">Шаг воронки</th>
                    <th className="px-4 py-3 text-right">Дошли</th>
                    <th className="px-4 py-3 text-right">Удержание</th>
                    <th className="px-4 py-3 text-right">Ушли с шага</th>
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
        </>
      );
    };

    const loadCheckout = async () => {
      await Promise.resolve();
      const checkout = cachedReport(
        "checkoutFormReport",
        () => checkoutFormReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      return (
        <>
      {/* Checkout Form Dwell Time Distribution */}
      <CheckoutForm report={checkout} />
        </>
      );
    };

    const loadCard = async () => {
      await Promise.resolve();
      const cardReport = cachedReport(
        "cardCheckoutReport",
        () => cardCheckoutReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      const outcomes = cachedReport(
        "payOutcomeReport",
        () => payOutcomeReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      const failures = cachedReport(
        "payFailuresReport",
        () => payFailuresReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      return (
        <>
      {/* Card Checkout Diagnostics & Abandonment */}
      <CardCheckoutDiagnostics report={cardReport} outcomes={outcomes} failures={failures} />
        </>
      );
    };

    const loadMethods = async () => {
      await Promise.resolve();
      const methods = cachedReport(
        "paymentMethodReport",
        () => paymentMethodReport(since, until, selectedFlowId, selectedCountry),
        since,
        until,
        selectedFlowId,
        selectedCountry,
      );
      return (
        <>
      {/* Payment Methods & Risk Analytics */}
      <PaymentMethodsSection groups={methods} />
        </>
      );
    };

    return (
      <>

      {/* Executive KPI Summary Cards */}
      <DynamicsCards cards={kpis} ctx={dynamicsCtx} gridClass="grid grid-cols-2 gap-4 lg:grid-cols-4" />

      {(activeFlow === "all" || activeFlow === TEST_ANALYTICS_FLOW || activeFlow === "default" || activeFlow === TEST_SPLIT_VARIANT) && (() => {
        const exp = getExperiment(ACTIVE_TEST_EXPERIMENT.id);
        const guardrails = cachedReport(
          `splitGuardrailsReport:${ACTIVE_TEST_EXPERIMENT.id}`,
          () => splitGuardrailsReport(since, until, [ACTIVE_TEST_EXPERIMENT.variantA, ACTIVE_TEST_EXPERIMENT.variantB], selectedCountry),
          since,
          until,
          selectedCountry,
        );
        const experimentView: ExperimentView = {
          id: exp.id,
          status: exp.status,
          trafficB: exp.trafficB,
          labelA: ACTIVE_TEST_EXPERIMENT.labelA,
          labelB: ACTIVE_TEST_EXPERIMENT.labelB,
          updatedAt: exp.updatedAt ? exp.updatedAt.toISOString() : null,
        };
        return (
          <FlowComparisonTable
            comparison={comparison}
            activeFlow={activeFlow}
            experiment={experimentView}
            guardrails={guardrails}
            fairToggle={offerFairToggle}
            parallelStepNote={
              q18Start
                ? "Параллельно идёт тест шага Q3 (q18 vs q18b) — результаты ниже в «Этапы воронки»."
                : null
            }
          />
        );
      })()}

      {/* Visual Macro Milestone Funnel */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">Макроэтапы воронки</h2>
            <p className="text-xs text-muted">Конверсия по ключевым этапам.</p>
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
                    охват {continuedLabel(st.overallRate)}
                  </div>
                </div>

                <div className="mt-3">
                  {i > 0 && st.conversionFromPrev !== null && (
                    <div className="mb-1 text-[11px] font-semibold text-muted">
                      <span className="text-brand font-bold">{st.conversionFromPrev}%</span> переход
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
        <Suspense fallback={<SectionFallback />}>
          <AsyncBody load={loadSteps} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <AsyncBody load={loadCheckout} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <AsyncBody load={loadCard} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <AsyncBody load={loadMethods} />
        </Suspense>
      </>
    );
  };
  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 overflow-x-clip">
      {header}
      <Suspense fallback={<TabBodyFallback />}>
        <AsyncBody load={loadFunnelBody} />
      </Suspense>
    </main>
  );
}
