import "server-only";
import { Suspense } from "react";
import { db } from "@/db";
import { minorPerMajor } from "@/lib/format";
import { resolveDateBounds, toUsdCents, type ResolvedDateBounds } from "@/lib/funnel";
import { blendedAdRatios, readMetaCommerce, type PaymentTotals } from "@/lib/meta-commerce";
import { DynamicsCards, type DynamicsCard } from "./dynamics/DynamicsCards";
import { sliceView, type DynamicsView } from "./dynamics/metrics";
import {
  isMetaDateRangeValid,
  loadSharedMetaReport,
  metaWeekRanges,
  META_FUNNELS,
  META_MAX_DAYS,
  metaDayKeys,
  readMetaScopes,
  widenMetaRange,
  type MetaDateRange,
} from "@/lib/meta-insights";

const loadMetaReport = loadSharedMetaReport;
const countFormat = new Intl.NumberFormat("en");
const roasFormat = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFormatter = (currency: string) => new Intl.NumberFormat("en", { style: "currency", currency });
const usd = currencyFormatter("USD");

const statusMessages = {
  "not-configured": "Meta Ads ещё не настроены для этой воронки.",
  "invalid-scope": "Проверьте рекламный аккаунт Meta и область кампаний для этой воронки. Области не должны пересекаться.",
  "invalid-range": `Выберите период до ${META_MAX_DAYS} дней, чтобы увидеть результаты Meta Ads.`,
  unavailable: "Данные Meta Ads сейчас недоступны. Проверьте доступ к аккаунту и попробуйте снова.",
};

const flowFor = { "/test": "test", "/quiz": "quiz" } as const;

function metaDynamicsView(
  dayKeys: string[],
  meta: { currency: string; timeZone: string; days: { day: string; spend: number }[] } | null,
  daily: ReadonlyMap<string, PaymentTotals> | null,
  note: string | null,
): DynamicsView | undefined {
  if (!dayKeys.length) return undefined;
  const spendByDay = new Map(meta?.days.map((d) => [d.day, d.spend]));
  const series: DynamicsView["series"] = {
    metaSpend: [], metaTrials: [], metaCpa: [], metaReports: [], metaReportRevenue: [], metaRoas: [],
  };
  for (const day of dayKeys) {
    const daySpend = meta ? spendByDay.get(day) ?? 0 : null;
    const dayPayments = daily ? daily.get(day) ?? { paidTrials: 0, paidReports: 0, reportUsdCents: 0 } : null;
    const daySpendUsd = meta && daySpend !== null ? toUsdCents(Math.round(daySpend * minorPerMajor(meta.currency)), meta.currency) : null;
    const ratios = blendedAdRatios(daySpend, dayPayments, daySpendUsd);
    series.metaSpend.push(daySpend);
    series.metaTrials.push(dayPayments?.paidTrials ?? null);
    series.metaCpa.push(ratios.trialCpa);
    series.metaReports.push(dayPayments?.paidReports ?? null);
    series.metaReportRevenue.push(dayPayments?.reportUsdCents ?? null);
    series.metaRoas.push(ratios.reportRoas);
  }
  return { days: dayKeys, series, timeZone: meta?.timeZone ?? "UTC+3", note };
}

async function loadMetaDynamics(funnel: keyof typeof flowFor, range: MetaDateRange): Promise<DynamicsView | undefined> {
  const report = await loadMetaReport(readMetaScopes(process.env)[funnel], range);
  const meta = report.status === "ready" ? report : null;
  let payments: ReturnType<typeof readMetaCommerce> | null = null;
  try {
    payments = readMetaCommerce(db.$client, {
      range,
      weeks: meta?.weeks ?? metaWeekRanges(range),
      timeZone: meta?.timeZone ?? "Etc/GMT-3",
      flow: flowFor[funnel],
      toUsdCents,
    });
  } catch {
    payments = null;
  }
  return metaDynamicsView(metaDayKeys(range), meta, payments?.daily ?? null, null);
}

async function MetaFunnelReport({ funnel, range, defaultRange }: {
  funnel: keyof typeof flowFor;
  range: MetaDateRange;
  defaultRange: boolean;
}) {
  const scope = readMetaScopes(process.env)[funnel];
  // Fetch the selected range, widened trend range, and last-7 preview together;
  // the shared loader dedupes identical requests.
  const primaryMeta = loadMetaReport(scope, range);
  const dynRange = widenMetaRange(range);
  const widened = dynRange.from !== range.from;
  const last7 = resolveDateBounds({ range: "7" });
  const previewRange = { from: last7.fromKey, to: last7.toKey };
  const previewNeeded = !(dynRange.from <= previewRange.from && dynRange.to >= previewRange.to);
  const [report, widenedReport, prefetchedPreview] = await Promise.all([
    primaryMeta,
    widened ? loadMetaReport(scope, dynRange) : Promise.resolve(null),
    previewNeeded ? loadMetaDynamics(funnel, previewRange) : Promise.resolve(undefined),
  ]);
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

  const currency = meta ? currencyFormatter(meta.currency) : null;
  const money = (value: number | null) => value === null || !currency ? "—" : currency.format(value);
  const count = (value: number | undefined) => value === undefined ? "—" : countFormat.format(value);
  const reportRevenue = (cents: number | null | undefined) => cents == null ? "—" : usd.format(cents / 100);
  const roas = (value: number | null) => value === null ? "—" : `${roasFormat.format(value)}×`;
  const spend = meta?.spend ?? null;
  const spendUsdCents = meta ? toUsdCents(Math.round(meta.spend * minorPerMajor(meta.currency)), meta.currency) : null;
  const total = payments?.total ?? null;
  const { trialCpa, reportRoas } = blendedAdRatios(spend, total, spendUsdCents);
  const valueClass = "text-xl sm:text-2xl text-ink";
  const cards: DynamicsCard[] = [
    { id: "metaSpend", kind: "currency", currency: meta?.currency, good: "none", label: "Общий спенд", value: money(spend), valueClass },
    { id: "metaTrials", kind: "count", label: "Куплено триалов", value: count(total?.paidTrials), valueClass },
    { id: "metaCpa", kind: "currency", currency: meta?.currency, good: "down", label: "Смешанный CPA триала", value: money(trialCpa), valueClass },
    { id: "metaReports", kind: "count", label: "Куплено апселов", value: count(total?.paidReports), valueClass },
    { id: "metaReportRevenue", kind: "money", label: "Выручка с апселов (USD)", value: reportRevenue(total?.reportUsdCents), valueClass },
    { id: "metaRoas", kind: "ratio", label: "Смешанный ROAS апселов", value: roas(reportRoas), valueClass },
  ];

  // Daily numbers. A short range is stretched back to 7 days so there is a trend to read.
  const dynReport = widenedReport ?? report;
  const dynMeta = dynReport.status === "ready" ? dynReport : null;
  let dynPayments: ReadonlyMap<string, PaymentTotals> | null = null;
  try {
    dynPayments = (widened
      ? readMetaCommerce(db.$client, {
          range: dynRange, weeks: dynMeta?.weeks ?? metaWeekRanges(dynRange), timeZone: dynMeta?.timeZone ?? meta?.timeZone ?? "Etc/GMT-3", flow: flowFor[funnel], toUsdCents,
        })
      : payments)?.daily ?? null;
  } catch {
    dynPayments = null;
  }
  const built = metaDynamicsView(
    metaDayKeys(dynRange),
    dynMeta,
    dynPayments,
    widened ? `Показаны 7 дней до ${dynRange.to}, чтобы был виден тренд. Карточки выше по-прежнему показывают выбранные даты.` : null,
  );
  const view = built && !dynMeta && meta ? { ...built, timeZone: meta.timeZone } : built;
  const preview =
    (view ? sliceView(view, last7.fromKey, last7.toKey) : null) ??
    prefetchedPreview ??
    (await loadMetaDynamics(funnel, previewRange));
  const hasActivity = (meta?.spend ?? 0) > 0 || (total?.paidTrials ?? 0) > 0 || (total?.paidReports ?? 0) > 0;
  const missingReportFx = total?.reportUsdCents === null || (meta != null && meta.spend > 0 && toUsdCents(0, meta.currency) === null);

  return (
    <div className="card space-y-4 p-4 sm:p-5">
      <div className="space-y-1">
        <h3 className="text-base font-extrabold text-ink">{funnel}</h3>
        <p className="text-sm text-muted">
          {defaultRange ? "Последние 30 дней: " : ""}{range.from === range.to ? range.from : `${range.from} — ${range.to}`} · {meta ? `${meta.timeZone} · расход Meta в ${meta.currency}` : "UTC+3 (только платежи из базы)"}
        </p>
      </div>
      {report.status !== "ready" && <p className="text-sm text-muted">{statusMessages[report.status]}</p>}
      {!payments && <p className="text-sm text-muted">Итоги платежей из базы сейчас недоступны.</p>}
      <DynamicsCards cards={cards} view={view} preview={preview} inset gridClass="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3" />
      {missingReportFx && (
        <p className="text-sm text-muted">Конвертация в USD недоступна для части сумм. Затронутая выручка отчётов или ROAS показаны как —.</p>
      )}
      {!hasActivity && payments && (
        <p className="text-sm text-muted">{meta ? "Нет расхода на рекламу и подтверждённых платежей" : "Нет подтверждённых платежей"} за эти даты.</p>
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
  const funnels = META_FUNNELS.filter((funnel) => {
    if (activeFlow === "all") return true;
    if (funnel === "/quiz") return activeFlow === "quiz";
    return activeFlow === "test";
  });
  const status = selectedCountry
    ? "Выберите все страны, чтобы увидеть результаты Meta Ads. Здесь итоги рекламного аккаунта и кампаний."
    : activeFlow === "default" || activeFlow === "half_v2" || activeFlow === "circles" || activeFlow === "triangles" || activeFlow === "horizon"
      ? "Meta Ads считаются для всей посадки /test. Откройте вкладку /test, чтобы увидеть расход и прибыль."
    : !funnels.length
      ? "Отчёт Meta Ads доступен только для /test и /quiz."
      : !isMetaDateRangeValid(range)
        ? statusMessages["invalid-range"]
        : null;
  return (
    <section aria-labelledby="meta-ads-heading" className="space-y-3">
      <h2 id="meta-ads-heading" className="text-lg font-extrabold text-ink">Meta Ads</h2>
      {status ? <p className="card p-4 text-sm text-muted">{status}</p> : (
        <>
          {/*<p className="max-w-prose text-sm text-muted">*/}
          {/*  Смешанный CPA пробного периода — расход Meta, делённый на подтверждённые в базе оплаченные пробные периоды. Смешанный ROAS отчётов — выручка отчётов, делённая на расход Meta.*/}
          {/*  Итоги следуют выбранному периоду. Платежи считаются по дате исполнения и могут прийти из любого источника трафика.*/}
          {/*</p>*/}
          {/*<p className="max-w-prose text-xs text-muted">*/}
          {/*  Платежи без распознанного потока воронки исключены. Выручка отчётов не включает полные возвраты и споры,*/}
          {/*  но включает частичные возвраты и комиссии. Оплаченные пробные периоды считаются до возвратов; продления не считаются.*/}
          {/*</p>*/}
          {funnels.map((funnel) => (
            <Suspense key={`${funnel}:${range.from}:${range.to}`} fallback={
              <div className="card p-4 text-sm text-muted" role="status">Загрузка Meta Ads для {funnel}…</div>
            }>
              <MetaFunnelReport funnel={funnel} range={range} defaultRange={defaultRange} />
            </Suspense>
          ))}
        </>
      )}
    </section>
  );
}
