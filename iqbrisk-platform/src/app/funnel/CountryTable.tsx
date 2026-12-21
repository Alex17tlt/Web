"use client";

import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/format";
import type { CountryMetricRow } from "@/lib/funnel";
import { RevenueBreakdownTip } from "./RevenueBreakdownTip";

type SortKey = "name" | "visitors" | "completionRate" | "emailLeads" | "openedPayment" | "boughtTrial" | "conversionRate" | "revenueUsdCents";
type Sort = { key: SortKey; dir: "asc" | "desc" } | null;

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Страна" },
  { key: "visitors", label: "Посетители" },
  { key: "completionRate", label: "Прошли квиз" },
  { key: "emailLeads", label: "Указали почту" },
  { key: "openedPayment", label: "Увидели оплату" },
  { key: "boughtTrial", label: "Купили триал" },
  { key: "conversionRate", label: "Конверсия в триал" },
  { key: "revenueUsdCents", label: "Выручка" },
];

function usd(cents: number) {
  return formatMoney(cents, "USD", "en");
}

function percentLabel(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value > 0 && value < 0.005) return "<0.01%";
  return `${(Math.round(value * 100) / 100).toFixed(2)}%`;
}

function compare(a: CountryMetricRow, b: CountryMetricRow, key: SortKey): number {
  if (key === "name") return a.name.localeCompare(b.name, "ru");
  // Missing rates (null) always sort as the lowest value.
  return (a[key] ?? -1) - (b[key] ?? -1);
}

export function CountryTable({
  rows,
  activeCountry,
  filterHrefs,
}: {
  rows: CountryMetricRow[];
  activeCountry: string;
  /** Per-country link that toggles the country filter (already resolved on the server). */
  filterHrefs: Record<string, string>;
}) {
  const [sort, setSort] = useState<Sort>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => sign * compare(a, b, sort.key) || b.visitors - a.visitors);
  }, [rows, sort]);

  function toggle(key: SortKey) {
    setSort((current) => {
      if (current?.key !== key) return { key, dir: key === "name" ? "asc" : "desc" };
      if (current.dir === (key === "name" ? "asc" : "desc")) return { key, dir: key === "name" ? "desc" : "asc" };
      return null; // third click restores the default order
    });
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-surface-2/20 text-xs font-semibold uppercase tracking-wider text-muted">
          <tr>
            {COLUMNS.map((col) => {
              const active = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={`px-4 py-3 ${col.key === "name" ? "" : "text-right"}`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(col.key)}
                    className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wider transition-colors hover:text-ink ${
                      active ? "text-ink" : ""
                    }`}
                  >
                    {col.label}
                    <span aria-hidden className={`text-[10px] ${active ? "" : "opacity-30"}`}>
                      {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const isActive = row.country === activeCountry;
            const charges = row.trialPaidCount + row.upsellPaidCount + row.renewalPaidCount;
            return (
              <tr
                key={row.country}
                className={`border-t border-line transition-colors ${isActive ? "bg-brand/5 font-semibold" : "hover:bg-surface-2/40"}`}
              >
                <td className="px-4 py-3">
                  <a
                    href={filterHrefs[row.country]}
                    title={isActive ? "Сбросить фильтр по стране" : "Отфильтровать по стране"}
                    className="flex items-center gap-2 hover:underline"
                  >
                    <span className="font-bold text-ink">{row.name}</span>
                    <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-xs text-muted">{row.country}</span>
                    {isActive && <span className="text-xs font-bold text-brand">✓</span>}
                  </a>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{row.visitors.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted">{percentLabel(row.completionRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.emailLeads.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.openedPayment.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink">{row.boughtTrial.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-brand">{percentLabel(row.conversionRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-ink">
                  {usd(row.revenueUsdCents)}
                  {row.revenueUsdCents > 0 || charges > 0 ? (
                    <div className="mt-1 flex justify-end">
                      <RevenueBreakdownTip label={`Из чего складывается выручка: ${row.name}`}>
                        <div className="mb-2 text-sm font-extrabold text-ink">
                          {row.name}: {usd(row.revenueUsdCents)}
                        </div>
                        <dl className="space-y-1.5">
                          {(
                            [
                              ["Триал", row.trialPaidCount, row.trialUsdCents],
                              ["Апсел", row.upsellPaidCount, row.upsellUsdCents],
                              ["Продления", row.renewalPaidCount, row.renewalUsdCents],
                            ] as const
                          ).map(([title, n, cents]) => (
                            <div key={title} className="flex items-baseline justify-between gap-3">
                              <dt className="text-muted">
                                {title} <span className="tabular-nums">× {n}</span>
                              </dt>
                              <dd className="font-bold tabular-nums text-ink">{usd(cents)}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-3 border-t border-line pt-2 text-muted">
                          Выручка = триалы + апселы + продления за период. Продления и апселы могут относиться к покупкам вне колонки «Купили триал».
                        </p>
                      </RevenueBreakdownTip>
                    </div>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
