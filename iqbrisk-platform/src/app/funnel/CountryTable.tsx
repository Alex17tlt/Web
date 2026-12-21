"use client";

import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/format";
import type { CountryMetricRow } from "@/lib/funnel";
import { RevenueBreakdownTip } from "./RevenueBreakdownTip";

type SortKey =
  | "name"
  | "visitors"
  | "completionRate"
  | "emailLeads"
  | "openedPayment"
  | "boughtTrial"
  | "conversionRate"
  | "boughtUpsell"
  | "upsellRate"
  | "renewedSubscriptions"
  | "revenueUsdCents";
type Sort = { key: SortKey; dir: "asc" | "desc" } | null;

/** `group` drives the coloured band above the header so related columns read together. */
const COLUMNS: { key: SortKey; label: string; group: string; hint?: string }[] = [
  { key: "name", label: "Страна", group: "" },
  { key: "visitors", label: "Посетители", group: "Воронка" },
  { key: "completionRate", label: "Прошли квиз", group: "Воронка", hint: "Доля посетителей, дошедших до анализа" },
  { key: "emailLeads", label: "Указали почту", group: "Воронка" },
  { key: "openedPayment", label: "Увидели оплату", group: "Воронка" },
  { key: "boughtTrial", label: "Купили триал", group: "Триал" },
  { key: "conversionRate", label: "Конверсия в триал", group: "Триал", hint: "Купили триал / посетители" },
  { key: "boughtUpsell", label: "Купили апсел", group: "Апсел" },
  { key: "upsellRate", label: "Конверсия в апсел", group: "Апсел", hint: "Купили апсел / купили триал" },
  {
    key: "renewedSubscriptions",
    label: "Продлили подписку",
    group: "Подписка",
    hint: "Подписки, у которых за период прошло платное продление после триала (уникальные подписчики)",
  },
  { key: "revenueUsdCents", label: "Выручка", group: "Деньги" },
];

const GROUP_STYLE: Record<string, string> = {
  "Воронка": "text-muted",
  "Триал": "text-brand",
  "Апсел": "text-purple-600",
  "Подписка": "text-emerald-600",
  "Деньги": "text-ink",
};

function csvCell(value: string | number | null) {
  if (value === null) return "";
  const text = String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const pct = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);
const dollars = (cents: number) => Math.round(cents) / 100;

function downloadCsv(rows: CountryMetricRow[]) {
  const header = [
    "Страна", "Код", "Посетители", "Прошли квиз", "Прошли квиз, %", "Указали почту", "Увидели оплату",
    "Купили триал", "Конверсия в триал, %", "Купили апсел", "Конверсия в апсел, %", "Продлили подписку",
    "Выручка, USD", "Триал, USD", "Апсел, USD", "Продления, USD", "Платежей-продлений",
  ];
  const lines = rows.map((r) =>
    [
      r.name, r.country, r.visitors, r.completedQuiz, pct(r.completionRate), r.emailLeads, r.openedPayment,
      r.boughtTrial, pct(r.conversionRate), r.boughtUpsell, pct(r.upsellRate), r.renewedSubscriptions,
      dollars(r.revenueUsdCents), dollars(r.trialUsdCents), dollars(r.upsellUsdCents), dollars(r.renewalUsdCents),
      r.renewalPaidCount,
    ].map(csvCell).join(";"),
  );
  // BOM so Excel reads Cyrillic as UTF-8; ";" is the delimiter Russian-locale Excel expects.
  const blob = new Blob(["\uFEFF" + [header.map(csvCell).join(";"), ...lines].join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `countries-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function countLabel(value: number) {
  return value === 0 ? "-" : value.toLocaleString();
}

function usd(cents: number) {
  return cents === 0 ? "-" : formatMoney(cents, "USD", "en");
}

function percentLabel(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value === 0) return "-";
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

  const totals = useMemo(() => {
    const sum = (pick: (r: CountryMetricRow) => number) => rows.reduce((acc, r) => acc + pick(r), 0);
    const visitors = sum((r) => r.visitors);
    const completedQuiz = sum((r) => r.completedQuiz);
    const boughtTrial = sum((r) => r.boughtTrial);
    const boughtUpsell = sum((r) => r.boughtUpsell);
    return {
      visitors,
      completionRate: visitors ? (completedQuiz / visitors) * 100 : null,
      emailLeads: sum((r) => r.emailLeads),
      openedPayment: sum((r) => r.openedPayment),
      boughtTrial,
      conversionRate: visitors ? (boughtTrial / visitors) * 100 : null,
      boughtUpsell,
      upsellRate: boughtTrial ? (boughtUpsell / boughtTrial) * 100 : null,
      renewedSubscriptions: sum((r) => r.renewedSubscriptions),
      revenueUsdCents: sum((r) => r.revenueUsdCents),
    };
  }, [rows]);

  const stickyName = "sticky left-0 z-10 bg-surface shadow-[1px_0_0_var(--iq-line)]";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2">
        <p className="text-xs text-muted">
          {rows.length} {rows.length === 1 ? "страна" : "стран"} · клик по заголовку — сортировка · прокручивайте вправо, если колонки не помещаются
        </p>
        <button
          type="button"
          onClick={() => downloadCsv(sorted)}
          className="shrink-0 rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface-3"
        >
          ↓ Скачать CSV
        </button>
      </div>
    <div className="max-h-[70vh] overflow-auto">
      <table className="w-full min-w-[1100px] text-left text-sm">
        <thead className="sticky top-0 z-20 border-b border-line bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
          <tr className="text-[10px]">
            {COLUMNS.map((col, i) => (
              <th
                key={col.key}
                className={`px-4 pt-2 pb-0 text-right font-bold ${GROUP_STYLE[col.group] ?? ""} ${i === 0 ? stickyName : ""} ${
                  COLUMNS[i - 1]?.group !== col.group ? "border-l border-line" : ""
                }`}
              >
                {COLUMNS[i - 1]?.group !== col.group ? <span className="float-left">{col.group}</span> : null}
              </th>
            ))}
          </tr>
          <tr>
            {COLUMNS.map((col, i) => {
              const active = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  title={col.hint}
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={`px-4 py-3 ${col.key === "name" ? "" : "text-right"} ${i === 0 ? stickyName : ""} ${
                    COLUMNS[i - 1]?.group !== col.group ? "border-l border-line" : ""
                  }`}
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
                <td className={`px-4 py-3 ${stickyName}`}>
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
                <td className="px-4 py-3 text-right tabular-nums border-l border-line">{countLabel(row.visitors)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted">{percentLabel(row.completionRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{countLabel(row.emailLeads)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{countLabel(row.openedPayment)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink border-l border-line">{countLabel(row.boughtTrial)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-brand">{percentLabel(row.conversionRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink border-l border-line">{countLabel(row.boughtUpsell)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-purple-600">{percentLabel(row.upsellRate)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-extrabold text-emerald-600 border-l border-line">{countLabel(row.renewedSubscriptions)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-ink border-l border-line">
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
                                {title} <span className="tabular-nums">× {countLabel(n)}</span>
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
        <tfoot className="sticky bottom-0 z-10 border-t-2 border-line bg-surface text-sm font-extrabold">
          <tr>
            <td className={`px-4 py-3 ${stickyName}`}>Итого</td>
            <td className="px-4 py-3 text-right tabular-nums border-l border-line">{countLabel(totals.visitors)}</td>
            <td className="px-4 py-3 text-right tabular-nums text-muted">{percentLabel(totals.completionRate)}</td>
            <td className="px-4 py-3 text-right tabular-nums">{countLabel(totals.emailLeads)}</td>
            <td className="px-4 py-3 text-right tabular-nums">{countLabel(totals.openedPayment)}</td>
            <td className="px-4 py-3 text-right tabular-nums border-l border-line">{countLabel(totals.boughtTrial)}</td>
            <td className="px-4 py-3 text-right tabular-nums text-brand">{percentLabel(totals.conversionRate)}</td>
            <td className="px-4 py-3 text-right tabular-nums border-l border-line">{countLabel(totals.boughtUpsell)}</td>
            <td className="px-4 py-3 text-right tabular-nums text-purple-600">{percentLabel(totals.upsellRate)}</td>
            <td className="px-4 py-3 text-right tabular-nums text-emerald-600 border-l border-line">{countLabel(totals.renewedSubscriptions)}</td>
            <td className="px-4 py-3 text-right tabular-nums border-l border-line">{usd(totals.revenueUsdCents)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    </div>
  );
}
