"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FunnelRange } from "@/lib/funnel";

type Props = {
  currentRange: FunnelRange | null;
  fromKey: string;
  toKey: string;
  activeFlow: string;
  activeCountry?: string;
  section: "funnel" | "revenue" | "members";
  displayLabel: string;
  isCustom: boolean;
  todayKey: string;
  yesterdayKey: string;
};

const PRESETS: { id: FunnelRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "all", label: "All time" },
];

function buildUrl(flow: string, country?: string, section: "funnel" | "revenue" | "members" = "funnel", range?: string, from?: string, to?: string) {
  const p = new URLSearchParams();
  if (flow && flow !== "all") p.set("flow", flow);
  if (country && country !== "all") p.set("country", country);
  if (section !== "funnel") p.set("section", section);
  if (range && range !== "all") p.set("range", range);
  if (from) p.set("from", from);
  if (to) p.set("to", to);
  const q = p.toString();
  return q ? `/funnel?${q}` : "/funnel";
}

export function DateRangeFilter({
  currentRange,
  fromKey,
  toKey,
  activeFlow,
  activeCountry,
  section,
  displayLabel,
  isCustom,
  todayKey,
  yesterdayKey,
}: Props) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(isCustom);
  const [fromInput, setFromInput] = useState(fromKey || todayKey);
  const [toInput, setToInput] = useState(toKey || todayKey);

  function handleQuickSet(from: string, to: string) {
    setFromInput(from);
    setToInput(to);
    router.push(buildUrl(activeFlow, activeCountry, section, undefined, from, to));
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fromInput || !toInput) return;
    const [start, end] = fromInput <= toInput ? [fromInput, toInput] : [toInput, fromInput];
    router.push(buildUrl(activeFlow, activeCountry, section, undefined, start, end));
  }

  return (
    <div className="space-y-3">
      {/* Preset Pills Row & Custom Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1 text-xs">
          {PRESETS.map((p) => {
            const isActive = !isCustom && currentRange === p.id;
            return (
              <a
                key={p.id}
                href={buildUrl(activeFlow, activeCountry, section, p.id)}
                onClick={(e) => {
                  e.preventDefault();
                  setShowCustom(false);
                  router.push(buildUrl(activeFlow, activeCountry, section, p.id));
                }}
                className={`rounded-xl px-3 py-1.5 font-bold transition-all ${
                  isActive
                    ? "bg-white text-ink shadow-sm"
                    : "text-muted hover:text-ink hover:bg-surface-3/60"
                }`}
              >
                {p.label}
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => setShowCustom((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold transition-all ${
              isCustom || showCustom
                ? "bg-brand text-white shadow-sm"
                : "text-muted hover:text-ink hover:bg-surface-3/60"
            }`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span>Custom Dates</span>
          </button>
        </div>

        {/* Current Active Date Range Badge */}
        <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-surface-2/60 px-3 py-1.5 text-xs text-muted shadow-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>
            Viewing: <strong className="font-semibold text-ink">{displayLabel}</strong>
          </span>
        </div>
      </div>

      {/* Expandable Custom Date Picker Bar */}
      {showCustom && (
        <form
          onSubmit={handleCustomSubmit}
          className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 rounded-2xl border border-line bg-surface p-3 sm:p-3.5 shadow-soft transition-all"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </span>
            <span>Select Range (UTC+3):</span>
          </div>

          <div className="flex flex-col min-[440px]:flex-row min-[440px]:items-center gap-2 w-full sm:w-auto">
            <div className="relative flex items-center min-w-0 w-full sm:w-auto">
              <span className="pointer-events-none absolute left-3 text-muted text-xs font-medium">From</span>
              <input
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                required
                className="w-full sm:w-auto min-w-0 rounded-xl border border-line bg-surface-2 pl-12 pr-2.5 py-1.5 text-xs font-semibold text-ink shadow-inner transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20 cursor-pointer"
                aria-label="Start date"
              />
            </div>

            <span className="text-muted font-bold text-center hidden min-[440px]:inline sm:inline">→</span>

            <div className="relative flex items-center min-w-0 w-full sm:w-auto">
              <span className="pointer-events-none absolute left-3 text-muted text-xs font-medium">To</span>
              <input
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                required
                className="w-full sm:w-auto min-w-0 rounded-xl border border-line bg-surface-2 pl-9 pr-2.5 py-1.5 text-xs font-semibold text-ink shadow-inner transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20 cursor-pointer"
                aria-label="End date"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-sm px-4 py-2 sm:py-1.5 text-xs font-bold w-full sm:w-auto">
            Apply
          </button>

          {/* Quick inline shortcut chips */}
          <div className="flex items-center gap-1.5 text-[11px] text-muted border-t sm:border-t-0 sm:border-l border-line pt-2.5 sm:pt-0 sm:pl-3 w-full sm:w-auto justify-between sm:justify-start">
            <span className="text-muted-2">Quick:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickSet(todayKey, todayKey)}
                className="rounded-lg px-2.5 py-1 bg-surface-2 hover:bg-surface-3 hover:text-ink transition font-medium"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleQuickSet(yesterdayKey, yesterdayKey)}
                className="rounded-lg px-2.5 py-1 bg-surface-2 hover:bg-surface-3 hover:text-ink transition font-medium"
              >
                Yesterday
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
