"use client";

import { useState } from "react";
import { deltaOf, formatMetric, shortDay, type Delta, type MetricKind } from "./metrics";

type Point = { x: number; y: number } | null;

/** Y range for a series. Counts and money start at zero; rates zoom in so small moves stay visible. */
function scaleFor(kind: MetricKind, values: (number | null)[]) {
  const real = values.filter((v): v is number => v !== null);
  if (real.length === 0) return { lo: 0, hi: 1 };
  const max = Math.max(...real);
  const min = Math.min(...real);
  if (kind !== "percent") return { lo: 0, hi: max > 0 ? max : 1 };
  const span = max - min;
  const pad = span > 0 ? span * 0.25 : Math.max(max * 0.2, 0.5);
  return { lo: Math.max(0, min - pad), hi: max + pad };
}

function toPoints(values: (number | null)[], lo: number, hi: number, top: number, bottom: number): Point[] {
  const n = values.length;
  const range = hi - lo || 1;
  return values.map((v, i) =>
    v === null
      ? null
      : { x: n === 1 ? 50 : (i / (n - 1)) * 100, y: bottom - ((v - lo) / range) * (bottom - top) },
  );
}

/** Path with a gap wherever a day has no value (e.g. a rate on a day with no visitors). */
function linePath(points: Point[]) {
  let d = "";
  let pen = false;
  for (const p of points) {
    if (!p) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)} `;
    pen = true;
  }
  return d.trim();
}

function areaPath(points: Point[], bottom: number) {
  const parts: string[] = [];
  let run: NonNullable<Point>[] = [];
  const flush = () => {
    if (run.length > 1) {
      const first = run[0];
      const last = run[run.length - 1];
      parts.push(
        `M${first.x.toFixed(2)} ${bottom} ` +
          run.map((p) => `L${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") +
          ` L${last.x.toFixed(2)} ${bottom} Z`,
      );
    }
    run = [];
  };
  for (const p of points) {
    if (p) run.push(p);
    else flush();
  }
  flush();
  return parts.join(" ");
}

/** good: which direction is an improvement. "none" keeps the chip neutral (e.g. ad spend). */
export function DeltaChip({ delta, className = "", good = "up" }: { delta: Delta | null; className?: string; good?: "up" | "down" | "none" }) {
  if (!delta) return <span className={`text-muted-2 ${className}`}>—</span>;
  const better = good === "none" ? 0 : good === "up" ? delta.dir : -delta.dir;
  const tone = better > 0 ? "text-emerald-600" : better < 0 ? "text-rose-600" : "text-muted";
  const arrow = delta.dir > 0 ? "▲" : delta.dir < 0 ? "▼" : "•";
  return (
    <span className={`whitespace-nowrap font-bold tabular-nums ${tone} ${className}`}>
      {arrow} {delta.label}
    </span>
  );
}

/** Tiny line with no axes, for the corner of a card. */
export function Sparkline({ values, kind, className = "" }: { values: (number | null)[]; kind: MetricKind; className?: string }) {
  const { lo, hi } = scaleFor(kind, values);
  const points = toPoints(values, lo, hi, 3, 27);
  const last = [...points].reverse().find((p) => p !== null) ?? null;
  return (
    <div className={`relative ${className}`} aria-hidden>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={areaPath(points, 30)} fill="currentColor" opacity={0.1} />
        <path
          d={linePath(points)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {last && (
        <span
          className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
          style={{ left: `${last.x}%`, top: `${(last.y / 30) * 100}%` }}
        />
      )}
    </div>
  );
}

/** Larger line chart. Hover or tap shows the day, the value and the change from the day before. */
export function TrendChart({ days, values, kind, currency, good }: { days: string[]; values: (number | null)[]; kind: MetricKind; currency?: string; good?: "up" | "down" | "none" }) {
  const [active, setActive] = useState<number | null>(null);
  const { lo, hi } = scaleFor(kind, values);
  const points = toPoints(values, lo, hi, 6, 94);
  const n = values.length;

  function pick(clientX: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    const frac = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    setActive(Math.max(0, Math.min(n - 1, Math.round(frac * (n - 1)))));
  }

  const activePoint = active !== null ? points[active] : null;
  const activeDelta = active !== null && active > 0 ? deltaOf(kind, values[active], values[active - 1]) : null;

  return (
    <div className="flex gap-2">
      <div className="flex w-14 shrink-0 flex-col justify-between py-1 text-right text-[10px] tabular-nums text-muted-2">
        <span>{formatMetric(kind, hi, currency)}</span>
        <span>{formatMetric(kind, lo, currency)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="relative h-44 cursor-crosshair touch-pan-y select-none text-brand"
          onMouseMove={(e) => pick(e.clientX, e.currentTarget)}
          onMouseLeave={() => setActive(null)}
          onTouchStart={(e) => pick(e.touches[0].clientX, e.currentTarget)}
          onTouchMove={(e) => pick(e.touches[0].clientX, e.currentTarget)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            {[6, 50, 94].map((y) => (
              <line key={y} x1={0} x2={100} y1={y} y2={y} className="stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            <path d={areaPath(points, 94)} fill="currentColor" opacity={0.1} />
            <path
              d={linePath(points)}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {points.map((p, i) =>
            p ? (
              <span
                key={days[i]}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-current ring-2 ring-surface ${
                  i === active ? "h-3 w-3" : "h-1.5 w-1.5"
                }`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              />
            ) : null,
          )}

          {active !== null && (
            <>
              <span
                className="pointer-events-none absolute inset-y-0 w-px bg-line"
                style={{ left: `${n === 1 ? 50 : (active / (n - 1)) * 100}%` }}
              />
              <div
                className="pointer-events-none absolute z-10 w-max rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-soft"
                style={{
                  left: `${n === 1 ? 50 : (active / (n - 1)) * 100}%`,
                  top: activePoint ? `${Math.max(0, activePoint.y - 4)}%` : "10%",
                  transform: `translate(-${n === 1 ? 50 : (active / (n - 1)) * 100}%, -100%)`,
                }}
              >
                <div className="font-semibold text-muted">{shortDay(days[active], true)}</div>
                <div className="font-black tabular-nums text-ink">{formatMetric(kind, values[active], currency)}</div>
                {activeDelta && <DeltaChip delta={activeDelta} good={good} className="text-[11px]" />}
              </div>
            </>
          )}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] font-medium text-muted-2">
          <span>{shortDay(days[0])}</span>
          {n > 2 && <span>{shortDay(days[Math.floor((n - 1) / 2)])}</span>}
          {n > 1 && <span>{shortDay(days[n - 1])}</span>}
        </div>
      </div>
    </div>
  );
}

/** One row per day, newest first, with the change from the day before. */
export function DayTable({ days, values, kind, currency, good }: { days: string[]; values: (number | null)[]; kind: MetricKind; currency?: string; good?: "up" | "down" | "none" }) {
  const rows = days.map((day, i) => ({ day, value: values[i], delta: i > 0 ? deltaOf(kind, values[i], values[i - 1]) : null })).reverse();
  return (
    <div className="max-h-48 overflow-y-auto rounded-xl border border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-surface-2 text-[10px] font-bold uppercase tracking-wider text-muted">
          <tr>
            <th className="px-3 py-2">День</th>
            <th className="px-3 py-2 text-right">Значение</th>
            <th className="px-3 py-2 text-right">к пред. дню</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.day} className="border-t border-line">
              <td className="px-3 py-1.5 font-medium text-muted">{shortDay(r.day, true)}</td>
              <td className="px-3 py-1.5 text-right font-bold tabular-nums text-ink">{formatMetric(kind, r.value, currency)}</td>
              <td className="px-3 py-1.5 text-right">
                <DeltaChip delta={r.delta} good={good} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
