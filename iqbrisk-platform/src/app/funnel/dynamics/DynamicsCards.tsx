"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { DynamicsReport } from "@/lib/funnel";
import { loadDynamics } from "../actions";
import { DayTable, DeltaChip, Sparkline, TrendChart } from "./charts";
import { deltaOf, formatMetric, METRICS, seriesOf, shortDay, type MetricId } from "./metrics";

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
type Variant = "a" | "b" | "c";

const VARIANTS: { id: Variant; label: string; hint: string }[] = [
  { id: "a", label: "A · Drawer", hint: "Trend icon on each card opens a drawer under it" },
  { id: "b", label: "B · Panel", hint: "Click a card to open one shared panel with metric tabs" },
  { id: "c", label: "C · Sparklines", hint: "Sparklines on every card plus a day-by-day table" },
];

const STORAGE_KEY = "funnel-dynamics-variant";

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

/** Variant C: every metric as a row, every day as a column, shaded by where the day sits in that row's range. */
function DayMatrix({ cards, data }: { cards: DynamicsCard[]; data: DynamicsReport }) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line bg-surface-2/30 px-5 py-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Day by day</h3>
        <p className="mt-0.5 text-[11px] text-muted">Darker means higher within that row. {data.note}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-surface-2/20 text-[10px] font-bold uppercase tracking-wider text-muted">
              <th className="sticky left-0 z-10 bg-surface px-4 py-2.5">Metric</th>
              {data.days.map((d) => (
                <th key={d.day} className="whitespace-nowrap px-3 py-2.5 text-right">
                  {shortDay(d.day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cards.map((card) => {
              const kind = METRICS[card.id].kind;
              const values = seriesOf(data.days, card.id);
              const real = values.filter((v): v is number => v !== null);
              const min = Math.min(...real);
              const max = Math.max(...real);
              return (
                <tr key={card.id} className="border-t border-line">
                  <td className="sticky left-0 z-10 whitespace-nowrap bg-surface px-4 py-2 font-bold text-ink">{card.label}</td>
                  {values.map((v, i) => {
                    const norm = v === null || max === min ? 0 : (v - min) / (max - min);
                    return (
                      <td
                        key={data.days[i].day}
                        className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-ink"
                        style={v === null ? undefined : { backgroundColor: `color-mix(in srgb, var(--iq-primary) ${Math.round(4 + norm * 26)}%, transparent)` }}
                      >
                        {formatMetric(kind, v)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * KPI cards with a per-day "dynamics" view. Three layouts are being compared (A, B, C);
 * the choice is remembered in the browser so it survives date and filter changes.
 */
export function DynamicsCards({ cards, ctx, gridClass }: { cards: DynamicsCard[]; ctx: Ctx; gridClass: string }) {
  const [variant, setVariant] = useState<Variant>("a");
  const [openA, setOpenA] = useState<MetricId | null>(null);
  const [selB, setSelB] = useState<MetricId | null>(null);
  const [matrixC, setMatrixC] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // Restores the saved preview choice after hydration; localStorage does not exist on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "a" || saved === "b" || saved === "c") setVariant(saved);
  }, []);

  function chooseVariant(next: Variant) {
    setVariant(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  const wanted = variant === "c" || (variant === "a" && openA !== null) || (variant === "b" && selB !== null);
  const { data, error, loading, retry } = useDynamics(ctx, wanted);
  const labelOf = (id: MetricId) => cards.find((c) => c.id === id)?.label ?? id;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2 text-[11px]">
        <span className="font-bold uppercase tracking-wider text-muted-2">Dynamics preview</span>
        <div className="flex items-center gap-1 rounded-xl bg-surface-2 p-1">
          {VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              title={v.hint}
              onClick={() => chooseVariant(v.id)}
              className={`rounded-lg px-2.5 py-1 font-bold transition ${variant === v.id ? "bg-brand text-white shadow-sm" : "text-muted hover:text-ink"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
        {variant === "c" && (
          <button
            type="button"
            onClick={() => setMatrixC((v) => !v)}
            className={`rounded-lg px-2.5 py-1 font-bold transition ${matrixC ? "bg-ink text-surface" : "bg-surface-2 text-muted hover:text-ink"}`}
          >
            Day by day {matrixC ? "▲" : "▼"}
          </button>
        )}
      </div>

      <div className={`${gridClass} grid-flow-dense`}>
        {cards.map((card) => {
          const span = card.featured ? "col-span-full" : "";
          const pad = card.featured ? "p-6" : "p-5";

          if (variant === "a") {
            const open = openA === card.id;
            return (
              <Fragment key={card.id}>
                <div className={`card group relative ${pad} ${span} ${open ? "ring-2 ring-brand/40" : ""}`}>
                  <CardBody
                    card={card}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setOpenA(open ? null : card.id)}
                        aria-expanded={open}
                        aria-label={`Show ${card.label} by day`}
                        title="Show by day"
                        className={`-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-brand/10 hover:text-brand focus-visible:opacity-100 pointer-coarse:opacity-100 ${
                          open ? "bg-brand/10 text-brand opacity-100" : "text-muted opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        <TrendIcon />
                      </button>
                    }
                  />
                </div>
                {open && (
                  <div className="col-span-full">
                    <DetailShell title={`${card.label} by day`} onClose={() => setOpenA(null)}>
                      {data ? <TrendDetail id={card.id} label={card.label} data={data} /> : <Status loading={loading} error={error} retry={retry} />}
                    </DetailShell>
                  </div>
                )}
              </Fragment>
            );
          }

          if (variant === "b") {
            const selected = selB === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelB(selected ? null : card.id)}
                aria-pressed={selected}
                className={`card group relative block w-full text-left transition hover:border-brand/40 ${pad} ${span} ${selected ? "ring-2 ring-brand/40" : ""}`}
              >
                <CardBody
                  card={card}
                  trailing={
                    <span
                      className={`flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition pointer-coarse:opacity-100 ${
                        selected ? "bg-brand text-white opacity-100" : "bg-brand/10 text-brand opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <TrendIcon className="h-3 w-3" />
                      Trend
                    </span>
                  }
                />
              </button>
            );
          }

          const values = data ? seriesOf(data.days, card.id) : null;
          const kind = METRICS[card.id].kind;
          const real = values?.filter((v): v is number => v !== null) ?? [];
          const delta = values && real.length > 1 ? deltaOf(kind, real[real.length - 1], real[0]) : null;
          return (
            <div key={card.id} className={`card ${pad} ${span}`}>
              <CardBody card={card} />
              <div className="mt-3 flex items-end justify-between gap-3">
                {values ? (
                  <Sparkline values={values} kind={kind} className="h-9 min-w-0 flex-1 text-brand" />
                ) : (
                  <div className="h-9 flex-1 animate-pulse rounded-lg bg-surface-2" />
                )}
                <div className="text-right text-[11px] leading-tight">
                  <DeltaChip delta={delta} />
                  <div className="text-muted-2">first → last day</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {variant === "b" && selB && (
        <DetailShell title={`${labelOf(selB)} by day`} onClose={() => setSelB(null)}>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {cards.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelB(c.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${selB === c.id ? "bg-brand text-white shadow-sm" : "bg-surface-2 text-muted hover:text-ink"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
          {data ? <TrendDetail id={selB} label={labelOf(selB)} data={data} /> : <Status loading={loading} error={error} retry={retry} />}
        </DetailShell>
      )}

      {variant === "c" && (
        <>
          <Status loading={false} error={error} retry={retry} />
          {matrixC && data && <DayMatrix cards={cards} data={data} />}
          {matrixC && !data && !error && <p className="py-4 text-center text-sm text-muted">Loading daily numbers…</p>}
          {data?.note && !matrixC && <p className="text-[11px] text-muted">Sparklines: {data.note}</p>}
        </>
      )}
    </div>
  );
}
