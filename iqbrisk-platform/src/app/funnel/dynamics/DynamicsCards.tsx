"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { DynamicsReport } from "@/lib/funnel";
import { loadDynamics } from "../actions";
import { DayTable, DeltaChip, Sparkline, TrendChart } from "./charts";
import { METRICS, sliceView, spanDelta, shortDay, viewFromReport, type DynamicsView, type MetricId, type MetricKind } from "./metrics";

export type DynamicsCard = {
  /** A site metric id (see METRICS), or any id that has a series in `view` together with `kind`. */
  id: string;
  /** Series key when it differs from `id`, so two cards can share one line. */
  seriesId?: string;
  /** Needed for ids that are not site metrics. */
  kind?: MetricKind;
  currency?: string;
  /** Which direction is an improvement; "none" keeps the change chip neutral. Default "up". */
  good?: "up" | "down" | "none";
  label: string;
  value: string;
  sub?: string;
  valueClass: string;
  subClass?: string;
  /** Spans the whole row and uses the large hero style (ARPPU). */
  featured?: boolean;
  /** Shown in the label row, beside the trend icon. */
  corner?: ReactNode;
  /** Replaces the default rate sentence under the day chart. */
  detailNote?: string;
  /** A headline with no daily series, kept in the same grid. */
  plain?: boolean;
};

type Ctx = { from: string; to: string; flow: string; country: string; previewFrom: string; previewTo: string };

/** The selected window already ends today, so its daily series includes the fixed last-7 preview. */
function rangeCoversPreview(ctx: Ctx) {
  return ctx.to === "" || ctx.to === ctx.previewTo;
}

function kindOf(card: Pick<DynamicsCard, "id" | "kind">): MetricKind {
  return card.kind ?? METRICS[card.id as MetricId].kind;
}

/** Loads per-day numbers the first time a trend is wanted, once per (dates, flow, country). */
function useDynamics(ctx: Ctx | undefined, enabled: boolean) {
  const { from, to, flow, country } = ctx ?? { from: "", to: "", flow: "all", country: "all" };
  const key = `${from}|${to}|${flow}|${country}`;
  const [results, setResults] = useState<Record<string, DynamicsReport>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState(0);
  const inflight = useRef(new Set<string>());
  const loaded = key in results;

  useEffect(() => {
    if (!enabled || loaded || inflight.current.has(key)) return;
    inflight.current.add(key);
    loadDynamics({ from, to, flow, country })
      .then((report) => setResults((prev) => ({ ...prev, [key]: report })))
      .catch(() => setErrors((prev) => ({ ...prev, [key]: "Не удалось загрузить цифры по дням." })))
      .finally(() => inflight.current.delete(key));
  }, [enabled, loaded, key, from, to, flow, country, attempt]);

  const data = results[key] ? viewFromReport(results[key]) : null;
  const error = errors[key] ?? null;
  return {
    data,
    error,
    loading: enabled && !data && !error,
    retry: () => {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setAttempt((n) => n + 1);
    },
  };
}

function TrendIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3 17l6-6 4 4 8-8M15 7h6v6" />
    </svg>
  );
}

function CardBody({ card, trailing }: { card: DynamicsCard; trailing?: ReactNode }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-muted">{card.label}</div>
        {trailing}
      </div>
      <div className={`mt-2 font-black tracking-tight ${card.featured ? "text-4xl" : ""} ${card.valueClass}`}>{card.value}</div>
      {card.sub && (
        <div className={card.subClass ?? "mt-1 truncate text-xs text-muted"} title={card.sub}>
          {card.sub}
        </div>
      )}
    </>
  );
}

function Status({ loading, error, retry }: { loading: boolean; error: string | null; retry: () => void }) {
  if (error) {
    return (
      <p className="py-8 text-center text-sm text-muted">
        {error}{" "}
        <button type="button" onClick={retry} className="font-bold text-brand hover:underline">
          Повторить
        </button>
      </p>
    );
  }
  if (loading) return <p className="py-8 text-center text-sm text-muted">Загрузка цифр по дням…</p>;
  return null;
}

function TrendDetail({ card, data }: { card: DynamicsCard; data: DynamicsView }) {
  const { id, label, currency, good } = card;
  const kind = kindOf(card);
  const values = data.series[card.seriesId ?? id] ?? data.days.map(() => null);
  const days = data.days;
  return (
    <div className="space-y-3">
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TrendChart key={id} days={days} values={values} kind={kind} currency={currency} good={good} />
        <DayTable days={days} values={values} kind={kind} currency={currency} good={good} />
      </div>
      <p className="text-[11px] text-muted">
        По дням: {label}, {shortDay(days[0])} – {shortDay(days[days.length - 1])} ({data.timeZone}).{" "}
        {card.detailNote ? `${card.detailNote} ` : kind === "percent" ? "Доля за день считается от посетителей этого дня. " : null}
        {id === "arppu" && "Каждый день учитывает только платящих в этот день. "}
        {id === "payingUsers" && "Кто заплатил в два разных дня, учтён в оба. "}
        {(id === "metaCpa" || id === "metaRoas") && "Каждый день делит расход или выручку этого дня на его собственные итоги; дни без пробных периодов или без расхода показаны с разрывом. "}
        {data.note}
      </p>
    </div>
  );
}

function DetailShell({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  return (
    <div className="card border-brand/30 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <TrendIcon className="h-3.5 w-3.5" />
          </span>
          {title}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xs font-bold text-muted hover:bg-surface-2 hover:text-ink">
            Закрыть ✕
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * KPI cards with a daily sparkline; the trend icon opens a drawer with the full chart and day table.
 * Pass `ctx` to load site metrics on demand, or `view` when the daily numbers are already on hand.
 * The small change on each tile is always the last 7 days. The sparkline and the opened chart follow `view` or `ctx`.
 * `inset` styles the cards as tiles for use inside another card.
 */
export function DynamicsCards({
  cards,
  ctx,
  view,
  preview,
  gridClass,
  inset = false,
  showNote = true,
}: {
  cards: DynamicsCard[];
  ctx?: Ctx;
  view?: DynamicsView;
  /** Last 7 days, used only for the change chip. Site metrics load this from `ctx` when omitted. */
  preview?: DynamicsView;
  gridClass: string;
  inset?: boolean;
  /** The window note. Turn off when another group on the page already shows it. */
  showNote?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const loaded = useDynamics(ctx, Boolean(ctx) && !view);
  const coversPreview = Boolean(ctx && rangeCoversPreview(ctx));
  const previewLoaded = useDynamics(
    ctx ? { ...ctx, from: ctx.previewFrom, to: ctx.previewTo } : undefined,
    Boolean(ctx) && !view && !preview && !coversPreview,
  );
  const data = view ?? loaded.data;
  const previewData =
    preview ??
    (ctx && data && coversPreview ? sliceView(data, ctx.previewFrom, ctx.previewTo) : null) ??
    previewLoaded.data;
  const { error, loading, retry } = loaded;
  const hasDynamics = Boolean(view || ctx);

  return (
    <div className="space-y-2">
      <div className={`${gridClass} grid-flow-dense`}>
        {cards.map((card) => {
          const isOpen = open === card.id;
          const kind = card.plain ? "count" : kindOf(card);
          const values = data && !card.plain ? (data.series[card.seriesId ?? card.id] ?? null) : null;
          const previewValues = previewData && !card.plain ? (previewData.series[card.seriesId ?? card.id] ?? null) : null;
          const delta = spanDelta(kind, previewValues);
          const shell = inset ? "rounded-xl border border-line bg-surface px-3 py-3 sm:px-4" : card.featured ? "card col-span-full p-6" : "card p-5";
          const trendButton = hasDynamics && !card.plain && (
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : card.id)}
              aria-expanded={isOpen}
              aria-label={`${card.label} по дням`}
              title="По дням"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition ${
                isOpen
                  ? "border-brand/30 bg-brand/10 text-brand"
                  : "border-line bg-surface-2 text-muted hover:border-brand/40 hover:bg-brand/10 hover:text-brand"
              }`}
            >
              <TrendIcon />
            </button>
          );
          return (
            <Fragment key={card.id}>
              <div className={`${shell} group relative hover:z-20 focus-within:z-20 ${isOpen ? "ring-2 ring-brand/40" : ""}`}>
                <CardBody
                  card={card}
                  trailing={
                    (card.corner || trendButton) && (
                      <span className="flex shrink-0 items-center gap-1">
                        {card.corner}
                        {trendButton}
                      </span>
                    )
                  }
                />
                {hasDynamics && !card.plain && (
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : card.id)}
                    tabIndex={-1}
                    aria-hidden
                    className="mt-3 flex w-full items-end justify-between gap-3 text-left"
                  >
                    {values ? (
                      <Sparkline values={values} kind={kind} className="h-9 min-w-0 flex-1 text-brand" />
                    ) : (
                      <div className={`h-9 flex-1 rounded-lg bg-surface-2 ${error ? "" : "animate-pulse"}`} />
                    )}
                    <div className="text-right text-[11px] leading-tight">
                      <DeltaChip delta={delta} good={card.good} />
                      <div className="text-muted-2">последние 7 дней</div>
                    </div>
                  </button>
                )}
              </div>
              {isOpen && (
                <div className="col-span-full">
                  <DetailShell title={`${card.label} по дням`} onClose={() => setOpen(null)}>
                    {data ? <TrendDetail card={card} data={data} /> : <Status loading={loading} error={error} retry={retry} />}
                  </DetailShell>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
      {error && !open && <Status loading={false} error={error} retry={retry} />}
      {showNote && data?.note && !open && <p className="text-[11px] text-muted">Мини-графики: {data.note}</p>}
    </div>
  );
}
