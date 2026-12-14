"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { DynamicsReport } from "@/lib/funnel";
import { loadDynamics } from "../actions";
import { DayTable, DeltaChip, Sparkline, TrendChart } from "./charts";
import { deltaOf, METRICS, seriesOf, shortDay, type MetricId } from "./metrics";

export type DynamicsCard = {
  id: MetricId;
  label: string;
  value: string;
  sub?: string;
  valueClass: string;
  subClass?: string;
  /** Spans the whole row and uses the large hero style (ARPPU). */
  featured?: boolean;
};

type Ctx = { from: string; to: string; flow: string; country: string };
/** Loads per-day numbers the first time a trend is wanted, once per (dates, flow, country). */
function useDynamics(ctx: Ctx, enabled: boolean) {
  const { from, to, flow, country } = ctx;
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
      .catch(() => setErrors((prev) => ({ ...prev, [key]: "Could not load the daily numbers." })))
      .finally(() => inflight.current.delete(key));
  }, [enabled, loaded, key, from, to, flow, country, attempt]);

  const data = results[key] ?? null;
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
          Try again
        </button>
      </p>
    );
  }
  if (loading) return <p className="py-8 text-center text-sm text-muted">Loading daily numbers…</p>;
  return null;
}

function TrendDetail({ id, label, data }: { id: MetricId; label: string; data: DynamicsReport }) {
  const kind = METRICS[id].kind;
  const values = seriesOf(data.days, id);
  const days = data.days.map((d) => d.day);
  return (
    <div className="space-y-3">
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TrendChart key={id} days={days} values={values} kind={kind} />
        <DayTable days={days} values={values} kind={kind} />
      </div>
      <p className="text-[11px] text-muted">
        Daily {label.toLowerCase()}, {shortDay(days[0])} – {shortDay(days[days.length - 1])} (UTC+3).{" "}
        {kind === "percent" && "Each day's rate uses that day's own visitors. "}
        {id === "arppu" && "Each day counts only that day's paying users. "}
        {id === "payingUsers" && "A person who pays on two days is counted on both. "}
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
            Close ✕
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

/** KPI cards with a daily sparkline; the trend icon opens a drawer with the full chart and day table. */
export function DynamicsCards({ cards, ctx, gridClass }: { cards: DynamicsCard[]; ctx: Ctx; gridClass: string }) {
  const [open, setOpen] = useState<MetricId | null>(null);
  const { data, error, loading, retry } = useDynamics(ctx, true);

  return (
    <div className="space-y-2">
      <div className={`${gridClass} grid-flow-dense`}>
        {cards.map((card) => {
          const isOpen = open === card.id;
          const kind = METRICS[card.id].kind;
          const values = data ? seriesOf(data.days, card.id) : null;
          const real = values?.filter((v): v is number => v !== null) ?? [];
          const delta = values && real.length > 1 ? deltaOf(kind, real[real.length - 1], real[0]) : null;
          return (
            <Fragment key={card.id}>
              <div className={`card group relative ${card.featured ? "col-span-full p-6" : "p-5"} ${isOpen ? "ring-2 ring-brand/40" : ""}`}>
                <CardBody
                  card={card}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : card.id)}
                      aria-expanded={isOpen}
                      aria-label={`Show ${card.label} by day`}
                      title="Show by day"
                      className={`-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-brand/10 hover:text-brand focus-visible:opacity-100 pointer-coarse:opacity-100 ${
                        isOpen ? "bg-brand/10 text-brand opacity-100" : "text-muted opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <TrendIcon />
                    </button>
                  }
                />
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
                    <DeltaChip delta={delta} />
                    <div className="text-muted-2">first → last day</div>
                  </div>
                </button>
              </div>
              {isOpen && (
                <div className="col-span-full">
                  <DetailShell title={`${card.label} by day`} onClose={() => setOpen(null)}>
                    {data ? <TrendDetail id={card.id} label={card.label} data={data} /> : <Status loading={loading} error={error} retry={retry} />}
                  </DetailShell>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
      {error && !open && <Status loading={false} error={error} retry={retry} />}
      {data?.note && !open && <p className="text-[11px] text-muted">Sparklines: {data.note}</p>}
    </div>
  );
}
