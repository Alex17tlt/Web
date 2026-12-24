"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatMoney } from "@/lib/format";
import {
  aggregateCohortSlices,
  buildCohortCsv,
  type CohortAggregated,
  type CohortGroupBy,
  type CohortReport,
} from "@/lib/cohort-metrics";

type ColumnId =
  | "label"
  | "maturity"
  | "trials"
  | "trialUsdCents"
  | "trialDeclined"
  | "upsellCount"
  | "upsellTakeRate"
  | "upsellUsdCents"
  | "upsellDeclined"
  | "refunds"
  | "r1Count"
  | "r1Rate"
  | "r2Count"
  | "renewalUsdCents"
  | "renewalDeclined"
  | "cancelRate"
  | "totalUsdCents"
  | "ltvUsdCents";

type GroupId = "cohort" | "trial" | "upsell" | "ren" | "total";

type ColDef = {
  id: ColumnId;
  label: string;
  group: GroupId;
  left?: boolean;
  sticky?: boolean;
  compact: boolean;
  grpEnd?: boolean;
  hint?: string;
};

const COLUMNS: ColDef[] = [
  { id: "label", label: "Страна", group: "cohort", left: true, sticky: true, compact: true },
  {
    id: "maturity",
    label: "Зрелость",
    group: "cohort",
    left: true,
    compact: true,
    grpEnd: true,
    hint: "Возраст когорты на сегодня и готовность 1-го и 2-го продлений",
  },

  { id: "trials", label: "Куплено", group: "trial", compact: true },
  { id: "trialUsdCents", label: "Сумма $", group: "trial", compact: true },
  {
    id: "trialDeclined",
    label: "Ошибка оплаты*",
    group: "trial",
    compact: false,
    grpEnd: true,
    hint: "События funnel_events.pay_declined на чекауте за те же даты/гео (не привязаны к userId)",
  },

  { id: "upsellCount", label: "Куплено", group: "upsell", compact: true },
  { id: "upsellTakeRate", label: "Take %", group: "upsell", compact: false, hint: "Доля триалов, купивших апсел" },
  { id: "upsellUsdCents", label: "Сумма $", group: "upsell", compact: true },
  {
    id: "upsellDeclined",
    label: "Ошибка оплаты",
    group: "upsell",
    compact: false,
    hint: "События upsell_declined по sessionId триалов когорты",
  },
  {
    id: "refunds",
    label: "Рефанды",
    group: "upsell",
    compact: false,
    grpEnd: true,
    hint: "Рефанды апселов и продлений (вычтены из сумм выручки)",
  },

  { id: "r1Count", label: "1-е", group: "ren", compact: true },
  {
    id: "r1Rate",
    label: "R1 %",
    group: "ren",
    compact: true,
    hint: "Конверсия из созревших триалов в 1-е продление",
  },
  { id: "r2Count", label: "2-е+", group: "ren", compact: false },
  {
    id: "renewalUsdCents",
    label: "Сумма $",
    group: "ren",
    compact: true,
    hint: "1-е + 2-е и последующие продления (без рефандов)",
  },
  {
    id: "renewalDeclined",
    label: "Ошибка оплаты",
    group: "ren",
    compact: false,
    hint: "Неуспешные инвойсы продлений (status = failed)",
  },
  {
    id: "cancelRate",
    label: "Отмены подписки %",
    group: "ren",
    compact: false,
    grpEnd: true,
    hint: "Доля отменённых или отменяющихся подписок среди триалов когорты",
  },

  { id: "totalUsdCents", label: "Выручка $", group: "total", compact: true },
  {
    id: "ltvUsdCents",
    label: "LTV $",
    group: "total",
    compact: true,
    hint: "Вся выручка когорты ÷ кол-во купленных триалов",
  },
];

const GROUP_META: Record<GroupId, { label: string; cls: string }> = {
  cohort: { label: "Когорта", cls: "bg-surface-2 text-muted" },
  trial: { label: "Триал", cls: "bg-brand/10 text-brand" },
  upsell: { label: "Апсел (отчёты)", cls: "bg-orange-500/10 text-orange-700 dark:text-orange-300" },
  ren: { label: "Продления (подписка)", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  total: { label: "Итого", cls: "bg-purple-500/10 text-purple-700 dark:text-purple-300" },
};

function usd(cents: number, showDecimals = false) {
  if (!showDecimals && cents === 0) return "—";
  const value = formatMoney(cents, "USD", "en");
  return showDecimals ? value : value.replace(/\.00$/, "");
}

function usdSmart(cents: number) {
  return Math.abs(cents) >= 100_000 ? usd(cents, false) : formatMoney(cents, "USD", "en");
}

function pctLabel(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(1)}%`;
}

function maturityPill(row: CohortAggregated, trialDays: number) {
  const ageStr = row.minAgeDays === row.maxAgeDays ? `${row.minAgeDays} дн.` : `${row.minAgeDays}–${row.maxAgeDays} дн.`;
  if (row.trials === 0) return { cls: "bg-surface-3 text-muted", text: ageStr };
  if (row.r2MatPct >= 99) return { cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", text: `${ageStr} · R1+R2` };
  if (row.r1MatPct >= 99) return { cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", text: `${ageStr} · R1 ✓` };
  if (row.r1MatPct > 0) return { cls: "bg-amber-500/15 text-amber-800 dark:text-amber-300", text: `${ageStr} · ${Math.round(row.r1MatPct)}%` };
  return { cls: "bg-rose-500/10 text-rose-700 dark:text-rose-300", text: `${ageStr} · <${trialDays} дн.` };
}

function sortValue(row: CohortAggregated, key: ColumnId): number {
  if (key === "maturity") return row.maxAgeDays;
  if (key === "label") return 0;
  return row[key] ?? -Infinity;
}

const HIDDEN_COLS_STORAGE_KEY = "iq_cohort_hidden_cols_v1";
const HIDDEN_COLS_EVENT = "iq:cohort-hidden-cols";
const COMPACT_HIDDEN_IDS: ColumnId[] = COLUMNS.filter((c) => !c.compact).map((c) => c.id);
const VALID_HIDEABLE_COLS = new Set<string>(COLUMNS.filter((c) => c.id !== "label").map((c) => c.id));
const GROUP_ORDER: GroupId[] = ["cohort", "trial", "upsell", "ren", "total"];

function subscribeHiddenCols(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(HIDDEN_COLS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(HIDDEN_COLS_EVENT, onChange);
  };
}

function readHiddenColsSnapshot(): string {
  try {
    return localStorage.getItem(HIDDEN_COLS_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parseHiddenCols(raw: string): Set<ColumnId> {
  const next = new Set<ColumnId>();
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === "string" && VALID_HIDEABLE_COLS.has(item)) next.add(item as ColumnId);
      }
    }
  } catch {}
  return next;
}

export function CohortTable({
  report,
  fromKey,
  toKey,
  displayLabel,
}: {
  report: CohortReport;
  fromKey: string;
  toKey: string;
  displayLabel: string;
}) {
  const [groupBy, setGroupBy] = useState<CohortGroupBy>("country");
  const hiddenColsRaw = useSyncExternalStore(subscribeHiddenCols, readHiddenColsSnapshot, () => "[]");
  const hiddenCols = useMemo(() => parseHiddenCols(hiddenColsRaw), [hiddenColsRaw]);
  const [colsOpen, setColsOpen] = useState(false);
  const colsMenuRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<ColumnId>("totalUsdCents");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!colsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (colsMenuRef.current && !colsMenuRef.current.contains(e.target as Node)) setColsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setColsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [colsOpen]);

  function updateHiddenCols(next: Set<ColumnId>) {
    try {
      localStorage.setItem(HIDDEN_COLS_STORAGE_KEY, JSON.stringify([...next]));
    } catch {}
    window.dispatchEvent(new Event(HIDDEN_COLS_EVENT));
  }

  function toggleColumn(id: ColumnId) {
    if (id === "label") return;
    const next = new Set(hiddenCols);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    updateHiddenCols(next);
  }

  const isAllVisible = hiddenCols.size === 0;
  const isCompactPreset =
    hiddenCols.size === COMPACT_HIDDEN_IDS.length && COMPACT_HIDDEN_IDS.every((id) => hiddenCols.has(id));

  const visibleCols = useMemo(
    () =>
      COLUMNS.filter((c) => c.id === "label" || !hiddenCols.has(c.id)).map((c) =>
        c.id === "label"
          ? { ...c, label: groupBy === "country" ? "Страна" : groupBy === "day" ? "Дата триала" : "Неделя" }
          : c,
      ),
    [hiddenCols, groupBy],
  );

  const { rows, total } = useMemo(() => {
    const grouped = aggregateCohortSlices(report.slices, groupBy, report.countryNames);
    const q = search.trim().toLowerCase();
    const filtered = q ? grouped.filter((r) => `${r.code} ${r.label}`.toLowerCase().includes(q)) : grouped;

    const dir = sortDir === "asc" ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === "label") return dir * a.label.localeCompare(b.label, "ru");
      return dir * (sortValue(a, sortKey) - sortValue(b, sortKey)) || b.trials - a.trials;
    });

    const allowedKeys = new Set(sorted.map((r) => r.key));
    const filteredSlices = q
      ? report.slices.filter((s) => {
          if (groupBy === "country") return allowedKeys.has(s.country);
          if (groupBy === "day") return allowedKeys.has(s.day);
          return sorted.some((r) => r.key <= s.day && s.day <= addDaysStr(r.key, 6));
        })
      : report.slices;
    const tot = aggregateCohortSlices(filteredSlices, "total", report.countryNames)[0] ??
      aggregateCohortSlices([], "total", report.countryNames)[0]!;

    return { rows: sorted, total: tot };
  }, [report.slices, report.countryNames, groupBy, search, sortKey, sortDir]);

  const maxLtv = useMemo(() => Math.max(100, ...rows.map((r) => r.ltvUsdCents)), [rows]);

  const effectiveFrom = fromKey || (report.slices[0]?.day ?? report.asOfDay);
  const effectiveTo = toKey || report.asOfDay;

  const csvText = useMemo(
    () => buildCohortCsv(rows, total, groupBy, effectiveFrom, effectiveTo),
    [rows, total, groupBy, effectiveFrom, effectiveTo],
  );

  function handleSort(key: ColumnId) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "label" ? "asc" : "desc");
    }
  }

  function handleGroupChange(next: CohortGroupBy) {
    setGroupBy(next);
    setSelectedKey(null);
    setSortKey(next === "country" ? "totalUsdCents" : "label");
    setSortDir("desc");
  }

  function downloadCsv() {
    const filename = `cohorts-${groupBy}-${effectiveFrom}_${effectiveTo}.csv`;
    const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyCsv() {
    try {
      await navigator.clipboard.writeText(csvText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  // Group header spans
  const headerGroups = useMemo(() => {
    const out: { id: GroupId; span: number }[] = [];
    for (const c of visibleCols) {
      const last = out[out.length - 1];
      if (last && last.id === c.group) last.span += 1;
      else out.push({ id: c.group, span: 1 });
    }
    return out;
  }, [visibleCols]);

  const ageLabel =
    total.minAgeDays === total.maxAgeDays ? `${total.minAgeDays} дн.` : `${total.minAgeDays}–${total.maxAgeDays} дн.`;

  return (
    <div className="space-y-4">
      {/* Slim totals ribbon */}
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft sm:grid-cols-3 lg:grid-cols-5">
        <div className="border-b border-r border-line p-3.5 sm:p-4 lg:border-b-0">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted">Куплено триалов</div>
          <div className="mt-1 text-2xl font-black tracking-tight text-ink tabular-nums">
            {total.trials.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            ошибок оплаты триала*: {total.trialDeclined.toLocaleString()}
          </div>
        </div>
        <div className="border-b border-line p-3.5 sm:border-r sm:p-4 lg:border-b-0">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted">Выручка когорты</div>
          <div className="mt-1 text-2xl font-black tracking-tight text-ink tabular-nums">
            {usdSmart(total.totalUsdCents)}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            рефандов вычтено: {total.refunds.toLocaleString()}
          </div>
        </div>
        <div className="border-b border-r border-line p-3.5 sm:p-4 lg:border-b-0">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted">LTV на триал</div>
          <div className="mt-1 text-2xl font-black tracking-tight text-brand tabular-nums">
            {formatMoney(total.ltvUsdCents, "USD", "en")}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            зрелость R1: {Math.round(total.r1MatPct)}% · R2: {Math.round(total.r2MatPct)}%
          </div>
        </div>
        <div className="border-b border-line p-3.5 sm:border-r sm:p-4 lg:border-b-0">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted">Конв. в 1-е продл.</div>
          <div className="mt-1 text-2xl font-black tracking-tight text-ink tabular-nums">
            {pctLabel(total.r1Rate)}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            {total.r1Count.toLocaleString()} из {total.r1Matured.toLocaleString()} созревших
          </div>
        </div>
        <div className="col-span-2 p-3.5 sm:col-span-1 sm:p-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-muted">Ошибки оплаты</div>
          <div className="mt-1 text-2xl font-black tracking-tight text-rose-600 tabular-nums">
            {total.cohortDeclines.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            апсел: {total.upsellDeclined.toLocaleString()} · продл.: {total.renewalDeclined.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Unified Table Card */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Строки:</span>
            <div className="inline-flex gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
              {(
                [
                  ["country", "По странам"],
                  ["day", "По дням"],
                  ["week", "По неделям"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleGroupChange(id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    groupBy === id ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative ml-1" ref={colsMenuRef}>
              <button
                type="button"
                onClick={() => setColsOpen((open) => !open)}
                aria-expanded={colsOpen}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  colsOpen || hiddenCols.size > 0
                    ? "border-brand/40 bg-brand/10 text-brand"
                    : "border-line bg-surface-2 text-ink hover:bg-surface-3"
                }`}
              >
                <span>
                  Колонки: {visibleCols.length}/{COLUMNS.length}
                </span>
                <span className="text-[10px]" aria-hidden="true">
                  {colsOpen ? "▲" : "▾"}
                </span>
              </button>

              {colsOpen && (
                <div className="absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-3 shadow-lift">
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
                      Показать колонки
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateHiddenCols(new Set())}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                          isAllVisible ? "bg-brand text-white" : "bg-surface-2 text-muted hover:text-ink"
                        }`}
                      >
                        Все
                      </button>
                      <button
                        type="button"
                        onClick={() => updateHiddenCols(new Set(COMPACT_HIDDEN_IDS))}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                          isCompactPreset ? "bg-brand text-white" : "bg-surface-2 text-muted hover:text-ink"
                        }`}
                      >
                        Компактно
                      </button>
                    </div>
                  </div>

                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {GROUP_ORDER.map((gid) => {
                      const groupCols = COLUMNS.filter((c) => c.group === gid && c.id !== "label");
                      if (groupCols.length === 0) return null;
                      return (
                        <div key={gid}>
                          <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-2">
                            {GROUP_META[gid].label}
                          </div>
                          <div className="space-y-1">
                            {groupCols.map((col) => {
                              const checked = !hiddenCols.has(col.id);
                              return (
                                <label
                                  key={col.id}
                                  className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-xs font-medium text-ink transition hover:bg-surface-2"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleColumn(col.id)}
                                    className="h-3.5 w-3.5 accent-brand"
                                  />
                                  <span className={checked ? "text-ink" : "text-muted"}>{col.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={groupBy === "country" ? "Поиск страны (US, DE…)" : "Поиск даты…"}
              aria-label="Фильтр строк таблицы когорт"
              className="w-44 max-w-full rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink placeholder:text-muted-2 focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvOpen(true)}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface-3"
            >
              Предпросмотр CSV
            </button>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand to-brand-2 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
              </svg>
              Экспорт CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/40 px-4 py-2 text-xs text-muted sm:px-5">
          <span>
            Когорта триалов: <strong className="text-ink">{displayLabel}</strong> → все платежи по{" "}
            <strong className="text-ink">{report.asOfDay}</strong> (возраст: {ageLabel})
          </span>
          <span className="text-[11px]">Нажмите на заголовок для сортировки или на строку для деталей</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-xs tabular-nums">
            <thead>
              <tr>
                {headerGroups.map((g, i) => {
                  const meta = GROUP_META[g.id];
                  return (
                    <th
                      key={`${g.id}-${i}`}
                      colSpan={g.span}
                      className={`border-b border-r border-line px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider last:border-r-0 ${
                        i === 0 ? "text-left" : "text-center"
                      } ${meta.cls}`}
                    >
                      {meta.label}
                    </th>
                  );
                })}
              </tr>
              <tr>
                {visibleCols.map((col) => {
                  const isSorted = sortKey === col.id;
                  const ariaSort = isSorted ? (sortDir === "asc" ? "ascending" : "descending") : "none";
                  return (
                    <th
                      key={col.id}
                      aria-sort={ariaSort}
                      title={col.hint}
                      onClick={() => handleSort(col.id)}
                      className={`cursor-pointer select-none border-b-2 border-line bg-surface px-2.5 py-2.5 text-[11px] font-bold text-muted transition hover:bg-surface-2 hover:text-ink last:border-r-0 ${
                        col.left ? "text-left" : "text-right"
                      } ${col.sticky ? "sticky left-0 z-20 border-r border-line" : "border-r border-line"} ${
                        col.grpEnd ? "border-r-2 border-r-line" : ""
                      }`}
                    >
                      <span>{col.label}</span>
                      <span
                        className={`ml-1 inline-block text-[9px] ${isSorted ? "text-brand opacity-100" : "opacity-35"}`}
                        aria-hidden="true"
                      >
                        {isSorted ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={visibleCols.length} className="px-4 py-10 text-center text-sm text-muted">
                    Нет данных по выбранным фильтрам.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const mat = maturityPill(row, report.trialDays);
                  const isSelected = selectedKey === row.key;
                  const declineEntries = Object.entries(row.declineCodes).sort((a, b) => b[1] - a[1]);

                  return (
                    <Fragment key={row.key}>
                      <tr
                        onClick={() => setSelectedKey(isSelected ? null : row.key)}
                        className={`group cursor-pointer transition-colors ${
                          isSelected ? "bg-brand/5" : "hover:bg-surface-2/60"
                        }`}
                      >
                        {visibleCols.map((col) => {
                          const cellBase = `border-b border-line px-2.5 py-2.5 last:border-r-0 ${
                            col.left ? "text-left" : "text-right"
                          } ${
                            col.sticky
                              ? `sticky left-0 z-10 border-r border-line ${
                                  isSelected ? "bg-surface-2" : "bg-surface group-hover:bg-surface-2"
                                }`
                              : "border-r border-line"
                          } ${col.grpEnd ? "border-r-2 border-r-line" : ""}`;

                          return (
                            <td key={col.id} className={cellBase}>
                              {renderCell(col.id, row, mat, maxLtv, isSelected)}
                            </td>
                          );
                        })}
                      </tr>

                      {isSelected && (
                        <tr>
                          <td
                            colSpan={visibleCols.length}
                            className="whitespace-normal border-b border-line bg-surface-2/40 px-4 py-3 text-left"
                          >
                            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                  Разбивка продлений
                                </div>
                                <div className="mt-1 space-y-0.5 text-ink">
                                  <div>
                                    1-е продление: <strong>{usd(row.r1UsdCents, true)}</strong> ({row.r1Count} оплат)
                                  </div>
                                  <div>
                                    2-е+ продления:{" "}
                                    <strong>
                                      {row.r2Matured > 0
                                        ? `${usd(row.r2UsdCents, true)} (${row.r2Count} оплат)`
                                        : `не созрело (${report.r2Days} дн.)`}
                                    </strong>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                  Коды ошибок оплаты (past_due)
                                </div>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {declineEntries.length === 0 ? (
                                    <span className="text-muted">Кодов нет</span>
                                  ) : (
                                    declineEntries.map(([code, cnt]) => (
                                      <span
                                        key={code}
                                        className="rounded bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-rose-600"
                                      >
                                        {code}: {cnt}
                                      </span>
                                    ))
                                  )}
                                </div>
                              </div>

                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                  Статусы подписок
                                </div>
                                <div className="mt-1 space-y-0.5 text-ink">
                                  <div>
                                    Активный триал: <strong>{row.activeTrialing}</strong>
                                  </div>
                                  <div>
                                    Past due: <strong>{row.pastDue}</strong> · Отмены подписки: <strong>{row.canceled}</strong>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                  Валюты и рефанды
                                </div>
                                <div className="mt-1 space-y-0.5 text-ink">
                                  <div>
                                    Валюты: <strong>{row.currencies.length ? row.currencies.join(", ") : "—"}</strong>
                                  </div>
                                  <div>
                                    Рефанды: апселов <strong>{row.upsellRefunded}</strong>, продлений{" "}
                                    <strong>{row.renewalRefunded}</strong>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-surface-2 font-extrabold text-ink">
                {visibleCols.map((col) => {
                  const footCls = `border-t-2 border-line px-2.5 py-2.5 last:border-r-0 ${
                    col.left ? "text-left" : "text-right"
                  } ${col.sticky ? "sticky left-0 z-10 border-r border-line bg-surface-2" : "border-r border-line"} ${
                    col.grpEnd ? "border-r-2 border-r-line" : ""
                  }`;
                  return (
                    <td key={col.id} className={footCls}>
                      {renderFooterCell(col.id, total, rows.length)}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-2 border-t border-line bg-surface-2/30 px-4 py-3 text-[11px] text-muted sm:grid-cols-2 sm:gap-6 sm:px-5">
          <p>
            <strong className="text-ink">Как считаются ошибки оплаты:</strong> «Ошибка оплаты*» в триале — события{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[10px] text-ink">funnel_events.pay_declined</code>{" "}
            за те же даты и страну (анонимные сессии чекаута). В апселе —{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[10px] text-ink">upsell_declined</code> по{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[10px] text-ink">sessionId</code> триалов когорты.
            В продлениях — неуспешные инвойсы{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[10px] text-ink">subscription_renewals</code>.
          </p>
          <p>
            <strong className="text-ink">Валюты и атрибуция:</strong> апселы привязаны по{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[10px] text-ink">userId</code> к последнему
            триалу до покупки (без двойного учёта). Курсы: {report.usdPerEur} USD/EUR и {report.usdPerJpy} USD/JPY.
            Рефанды апселов и продлений исключены; рефанды триалов в схеме checkouts не хранятся.
            {report.skippedCurrencies.length > 0 && (
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {" "}
                Валюты без курса (не вошли в USD): {report.skippedCurrencies.join(", ")}.
              </span>
            )}
          </p>
        </div>
      </section>

      {/* CSV Preview Modal */}
      {csvOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cohort-csv-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCsvOpen(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h3 id="cohort-csv-title" className="text-sm font-extrabold text-ink">
                Предпросмотр CSV (UTF-8, разделитель «;» для Excel)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyCsv}
                  className="rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink hover:bg-surface-3"
                >
                  {copied ? "Скопировано ✓" : "Копировать"}
                </button>
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
                >
                  Скачать .csv
                </button>
                <button
                  type="button"
                  onClick={() => setCsvOpen(false)}
                  className="rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted hover:text-ink"
                >
                  Закрыть
                </button>
              </div>
            </div>
            <div className="overflow-auto p-4">
              <pre className="overflow-x-auto rounded-xl border border-line bg-surface-2/40 p-3 font-mono text-[11px] leading-relaxed text-ink">
                {csvText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function addDaysStr(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function renderCell(
  colId: ColumnId,
  row: CohortAggregated,
  mat: { cls: string; text: string },
  maxLtv: number,
  isSelected: boolean,
) {
  switch (colId) {
    case "label":
      return (
        <div className="flex min-w-[140px] items-center gap-2">
          {row.code && (
            <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
              {row.code}
            </span>
          )}
          <span className="font-bold text-ink">{row.label}</span>
          <span
            className={`ml-auto text-[10px] text-muted-2 transition-transform ${isSelected ? "rotate-90 text-brand" : ""}`}
            aria-hidden="true"
          >
            ▸
          </span>
        </div>
      );
    case "maturity":
      return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold ${mat.cls}`}>{mat.text}</span>;
    case "trials":
      return row.trials === 0 ? <span className="text-muted-2">0</span> : row.trials.toLocaleString();
    case "trialUsdCents":
      return usd(row.trialUsdCents);
    case "trialDeclined":
      return row.trialDeclined > 0 ? (
        <span className="font-bold text-rose-600">{row.trialDeclined.toLocaleString()}</span>
      ) : (
        <span className="text-muted-2">0</span>
      );
    case "upsellCount":
      return row.upsellCount === 0 ? <span className="text-muted-2">0</span> : row.upsellCount.toLocaleString();
    case "upsellTakeRate":
      return pctLabel(row.upsellTakeRate);
    case "upsellUsdCents":
      return usd(row.upsellUsdCents);
    case "upsellDeclined":
      return row.upsellDeclined > 0 ? (
        <span className="font-bold text-rose-600">{row.upsellDeclined.toLocaleString()}</span>
      ) : (
        <span className="text-muted-2">0</span>
      );
    case "refunds":
      return row.refunds > 0 ? row.refunds.toLocaleString() : <span className="text-muted-2">0</span>;
    case "r1Count":
      return row.r1Matured === 0 && row.r1Count === 0 ? (
        <span className="text-muted-2">—</span>
      ) : (
        row.r1Count.toLocaleString()
      );
    case "r1Rate":
      return row.r1Rate === null ? <span className="text-muted-2">—</span> : pctLabel(row.r1Rate);
    case "r2Count":
      return row.r2Matured === 0 && row.r2Count === 0 ? (
        <span className="text-muted-2">—</span>
      ) : (
        row.r2Count.toLocaleString()
      );
    case "renewalUsdCents":
      return row.r1Matured === 0 && row.renewalUsdCents === 0 ? (
        <span className="text-muted-2">—</span>
      ) : (
        usd(row.renewalUsdCents)
      );
    case "renewalDeclined":
      return row.r1Matured === 0 && row.renewalDeclined === 0 ? (
        <span className="text-muted-2">—</span>
      ) : row.renewalDeclined > 0 ? (
        <span className="font-bold text-rose-600">{row.renewalDeclined.toLocaleString()}</span>
      ) : (
        <span className="text-muted-2">0</span>
      );
    case "cancelRate":
      return row.cancelRate === null ? <span className="text-muted-2">—</span> : pctLabel(row.cancelRate);
    case "totalUsdCents":
      return <span className="font-extrabold text-ink">{usd(row.totalUsdCents)}</span>;
    case "ltvUsdCents": {
      const width = Math.min(100, maxLtv > 0 ? (row.ltvUsdCents / maxLtv) * 100 : 0);
      return (
        <span className="inline-flex items-center justify-end gap-2">
          <span className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-surface-3 sm:inline-block" aria-hidden="true">
            <span className="block h-full rounded-full bg-brand" style={{ width: `${width}%` }} />
          </span>
          <span className="font-extrabold text-ink">{formatMoney(row.ltvUsdCents, "USD", "en")}</span>
        </span>
      );
    }
  }
}

function renderFooterCell(colId: ColumnId, total: CohortAggregated, rowCount: number) {
  switch (colId) {
    case "label":
      return `Итого (${rowCount})`;
    case "maturity":
      return total.minAgeDays === total.maxAgeDays
        ? `${total.minAgeDays} дн.`
        : `${total.minAgeDays}–${total.maxAgeDays} дн.`;
    case "trials":
      return total.trials.toLocaleString();
    case "trialUsdCents":
      return usd(total.trialUsdCents);
    case "trialDeclined":
      return total.trialDeclined.toLocaleString();
    case "upsellCount":
      return total.upsellCount.toLocaleString();
    case "upsellTakeRate":
      return pctLabel(total.upsellTakeRate);
    case "upsellUsdCents":
      return usd(total.upsellUsdCents);
    case "upsellDeclined":
      return total.upsellDeclined.toLocaleString();
    case "refunds":
      return total.refunds.toLocaleString();
    case "r1Count":
      return total.r1Matured === 0 && total.r1Count === 0 ? "—" : total.r1Count.toLocaleString();
    case "r1Rate":
      return pctLabel(total.r1Rate);
    case "r2Count":
      return total.r2Matured === 0 && total.r2Count === 0 ? "—" : total.r2Count.toLocaleString();
    case "renewalUsdCents":
      return total.r1Matured === 0 && total.renewalUsdCents === 0 ? "—" : usd(total.renewalUsdCents);
    case "renewalDeclined":
      return total.r1Matured === 0 && total.renewalDeclined === 0 ? "—" : total.renewalDeclined.toLocaleString();
    case "cancelRate":
      return pctLabel(total.cancelRate);
    case "totalUsdCents":
      return usd(total.totalUsdCents);
    case "ltvUsdCents":
      return formatMoney(total.ltvUsdCents, "USD", "en");
  }
}
