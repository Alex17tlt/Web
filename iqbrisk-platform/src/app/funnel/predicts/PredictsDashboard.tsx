"use client";

import { Fragment, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/format";
import {
  buildPredictsCsv,
  buildPredictsTable,
  PREDICTS_RETENTION_KEYS,
  PREDICTS_STEPS,
  type PredictsAssumptions,
  type PredictsDataset,
  type PredictsGroupBy,
  type PredictsRetentionKey,
  type PredictsRow,
  type PredictsStepMetrics,
  type PredictsStepNumber,
} from "@/lib/predicts-metrics";
import { refreshPredictsSpend, updatePredictsSettings } from "./actions";

type Props = {
  dataset: PredictsDataset;
  initialSettings: PredictsAssumptions & { updatedAt: string | null };
};

const RETENTION_LABELS: Record<PredictsRetentionKey, { short: string; full: string; hint: string }> = {
  r2: {
    short: "2-я подписка",
    full: "2-я подписка (2-й месяц)",
    hint: "2-е ежемесячное списание (~через 30 дней после 1-й подписки). План считается в % от 1-х подписок.",
  },
  r3: {
    short: "3-я подписка",
    full: "3-я подписка (3-й месяц)",
    hint: "3-е ежемесячное списание (~через 60 дней после 1-й подписки). План считается в % от 1-х подписок.",
  },
  r4: {
    short: "4-я подписка",
    full: "4-я подписка (4-й месяц)",
    hint: "4-е ежемесячное списание (~через 90 дней после 1-й подписки). План считается в % от 1-х подписок.",
  },
  r5: {
    short: "5-я подписка",
    full: "5-я подписка (5-й месяц)",
    hint: "5-е ежемесячное списание (~через 120 дней после 1-й подписки). План считается в % от 1-х подписок.",
  },
  r6: {
    short: "6-я подписка",
    full: "6-я подписка (6-й месяц)",
    hint: "6-е ежемесячное списание (~через 150 дней после 1-й подписки). План считается в % от 1-х подписок.",
  },
};

/** Fixed-position hover tooltip so table scroll containers (`overflow-x-auto`) never clip popups. */
function HintLabel({
  label,
  hint,
  className = "",
}: {
  label: string;
  hint: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function show() {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(16, Math.min(window.innerWidth - 260, rect.left + rect.width / 2 - 120));
    const y = Math.max(12, rect.top - 10);
    setPos({ x, y });
  }

  return (
    <span
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={() => setPos(null)}
      onFocus={show}
      onBlur={() => setPos(null)}
      tabIndex={0}
      aria-label={`${label}. ${hint}`}
      className={`inline-flex cursor-help items-center gap-1 underline decoration-dotted decoration-muted-2/70 underline-offset-2 focus:outline-none ${className}`}
    >
      <span>{label}</span>
      {pos && (
        <span
          role="tooltip"
          style={{ left: pos.x, top: pos.y, transform: "translateY(-100%)" }}
          className="pointer-events-none fixed z-[90] w-60 whitespace-normal rounded-xl border border-line bg-ink px-3 py-2 text-left text-[11px] font-medium leading-snug text-surface shadow-lift"
        >
          <span className="block font-extrabold">{label}</span>
          <span className="mt-0.5 block opacity-85">{hint}</span>
        </span>
      )}
    </span>
  );
}

function usd(cents: number | null, showDecimals = false) {
  if (cents === null || !Number.isFinite(cents)) return "—";
  const value = formatMoney(cents, "USD", "en");
  return showDecimals ? value : value.replace(/\.00$/, "");
}

function usdSigned(cents: number | null) {
  if (cents === null || !Number.isFinite(cents)) return "—";
  const prefix = cents > 0 ? "+" : cents < 0 ? "−" : "";
  return `${prefix}${usd(Math.abs(cents))}`;
}

function usdSmart(cents: number | null) {
  if (cents === null || !Number.isFinite(cents)) return "—";
  return Math.abs(cents) >= 100_000 ? usd(cents, false) : formatMoney(cents, "USD", "en");
}

function pctLabel(value: number | null, digits = 1) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

function ppSigned(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  const prefix = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${prefix}${Math.abs(value).toFixed(1)} п.п.`;
}

function countFmt(value: number | null, digits = 1) {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en", { maximumFractionDigits: digits });
}

function formatSyncTime(iso: string | null) {
  if (!iso) return "не синхронизирован";
  try {
    return new Date(iso).toLocaleString("ru", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Etc/GMT-3",
    });
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

function maturityPill(row: PredictsRow) {
  if (row.trials === 0) return { cls: "bg-surface-3 text-muted", text: "нет триалов" };
  let maxMatured = 0;
  for (const s of PREDICTS_STEPS) {
    if (row.steps[s].maturedPct >= 99) maxMatured = s;
  }
  if (maxMatured >= 6) {
    return { cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", text: "1–6 подписки ✓" };
  }
  if (maxMatured >= 1) {
    const next = (maxMatured + 1) as PredictsStepNumber;
    const nextPct = Math.round(row.steps[next].maturedPct);
    const tail = nextPct > 0 ? ` · ${next}-я: ${nextPct}%` : "";
    return { cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", text: `${maxMatured}-я ✓${tail}` };
  }
  const firstPct = Math.round(row.steps[1].maturedPct);
  if (firstPct > 0) {
    return { cls: "bg-amber-500/15 text-amber-800 dark:text-amber-300", text: `1-я: ${firstPct}%` };
  }
  return { cls: "bg-rose-500/10 text-rose-700 dark:text-rose-300", text: "новая когорта" };
}

function stepTone(step: PredictsStepMetrics): string {
  if (step.status === "pending" && step.actualCount === 0) return "text-muted-2";
  if (step.deltaUsdCents === null) return "text-ink";
  if (step.deltaUsdCents >= 0) return "text-emerald-700 dark:text-emerald-300";
  return step.status === "matured"
    ? "text-rose-600 dark:text-rose-400"
    : "text-amber-700 dark:text-amber-300";
}

function parseNum(raw: string, fallback: number, min: number, max: number) {
  const normalized = raw.replace(",", ".").trim();
  if (normalized === "") return fallback;
  const n = Number(normalized);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sameAssumptions(a: PredictsAssumptions, b: PredictsAssumptions) {
  if (Math.abs(a.cardFeePct - b.cardFeePct) > 0.0001) return false;
  return PREDICTS_RETENTION_KEYS.every((k) => Math.abs(a.retentionPct[k] - b.retentionPct[k]) <= 0.0001);
}

export function PredictsDashboard({ dataset, initialSettings }: Props) {
  const router = useRouter();
  const [groupBy, setGroupBy] = useState<PredictsGroupBy>("month");
  const [detailed, setDetailed] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [savedSettings, setSavedSettings] = useState<PredictsAssumptions & { updatedAt: string | null }>(initialSettings);
  const [draft, setDraft] = useState<PredictsAssumptions>({
    cardFeePct: initialSettings.cardFeePct,
    retentionPct: { ...initialSettings.retentionPct },
  });
  const [saveMessage, setSaveMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [isSyncing, startSyncing] = useTransition();

  const dirty = !sameAssumptions(draft, savedSettings);

  const { rows, total } = useMemo(
    () => buildPredictsTable(dataset, groupBy, draft),
    [dataset, groupBy, draft],
  );

  const csvText = useMemo(
    () => buildPredictsCsv(rows, total, draft, dataset.asOfDay),
    [rows, total, draft, dataset.asOfDay],
  );

  function setCardFee(val: string) {
    setSaveMessage(null);
    setDraft((prev) => ({ ...prev, cardFeePct: parseNum(val, prev.cardFeePct, 0, 30) }));
  }

  function setRetention(key: PredictsRetentionKey, val: string) {
    setSaveMessage(null);
    setDraft((prev) => ({
      ...prev,
      retentionPct: { ...prev.retentionPct, [key]: parseNum(val, prev.retentionPct[key], 0, 100) },
    }));
  }

  function resetDraft() {
    setSaveMessage(null);
    setDraft({
      cardFeePct: savedSettings.cardFeePct,
      retentionPct: { ...savedSettings.retentionPct },
    });
  }

  function handleSaveSettings() {
    setSaveMessage(null);
    startSaving(async () => {
      const res = await updatePredictsSettings(draft);
      if (!res.ok) {
        setSaveMessage({ kind: "err", text: res.error });
        return;
      }
      setSavedSettings(res.settings);
      setDraft({
        cardFeePct: res.settings.cardFeePct,
        retentionPct: { ...res.settings.retentionPct },
      });
      setSaveMessage({ kind: "ok", text: "Сохранено для всех" });
    });
  }

  function handleSyncSpend() {
    setSyncMessage(null);
    startSyncing(async () => {
      const res = await refreshPredictsSpend({
        from: dataset.rangeFrom,
        to: dataset.rangeTo,
        flow: dataset.flow === "test" || dataset.flow === "quiz" ? dataset.flow : "all",
      });
      if (!res.ok) {
        setSyncMessage({ kind: "err", text: res.error });
        return;
      }
      setSyncMessage({ kind: "ok", text: `Обновлено дней: ${res.totalSynced}` });
      router.refresh();
    });
  }

  function downloadCsv() {
    const filename = `predicts-${groupBy}-${dataset.rangeFrom}_${dataset.rangeTo}-asof-${dataset.asOfDay}.csv`;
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

  const spendIncomplete = dataset.spendDaysTotal > 0 && dataset.spendDaysSynced < dataset.spendDaysTotal;
  const colSpanAll = detailed ? 24 : 20;

  return (
    <div className="space-y-5">
      {/* Editable Assumptions Bar */}
      <section className="card p-4 sm:p-5 space-y-3" aria-label="Параметры прогноза">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">Допущения плана</h2>
              {dirty && (
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
                  Есть несохранённые изменения
                </span>
              )}
              {saveMessage && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                    saveMessage.kind === "ok"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {saveMessage.text}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Комиссию карты уточнить у Альбины (~3%). План удержания на 2–6-ю подписку задаётся в % от 1-х подписок (уточнить у Алины). Правки мгновенно пересчитывают таблицу.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <button
                type="button"
                onClick={resetDraft}
                disabled={isSaving}
                className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted transition hover:bg-surface-3 hover:text-ink"
              >
                Сбросить
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving || !dirty}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                dirty
                  ? "bg-brand text-white shadow-sm hover:opacity-95"
                  : "bg-surface-2 text-muted cursor-not-allowed"
              }`}
            >
              {isSaving ? "Сохранение…" : "Сохранить для всех"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <label className="rounded-xl border border-line bg-surface-2/50 p-2.5 flex flex-col gap-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-muted">
              Комиссия карты, %
            </span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={draft.cardFeePct}
                onChange={(e) => setCardFee(e.target.value)}
                className="w-full bg-transparent text-base font-black tabular-nums text-ink focus:outline-none"
              />
              <span className="text-xs font-bold text-muted">%</span>
            </div>
          </label>
          {PREDICTS_RETENTION_KEYS.map((key) => (
            <label key={key} className="rounded-xl border border-line bg-surface-2/50 p-2.5 flex flex-col gap-1">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-muted" title={RETENTION_LABELS[key].hint}>
                План: {RETENTION_LABELS[key].short}
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.retentionPct[key]}
                  onChange={(e) => setRetention(key, e.target.value)}
                  className="w-full bg-transparent text-base font-black tabular-nums text-ink focus:outline-none"
                />
                <span className="text-xs font-bold text-muted">%</span>
              </div>
            </label>
          ))}
        </div>
        {savedSettings.updatedAt && (
          <p className="text-[11px] text-muted-2">
            Последнее сохранение: {formatSyncTime(savedSettings.updatedAt)} (UTC+3)
          </p>
        )}
      </section>

      {/* Meta Status Banner */}
      {(dataset.metaStatusMessage || spendIncomplete) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <span>{dataset.metaStatusMessage ?? `Загружено ${dataset.spendDaysSynced} из ${dataset.spendDaysTotal} дней спенда Meta.`}</span>
          <button
            type="button"
            onClick={handleSyncSpend}
            disabled={isSyncing}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
          >
            {isSyncing ? "Обновление…" : "Догрузить спенд"}
          </button>
        </div>
      )}

      {/* Executive KPI Ribbon */}
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft sm:grid-cols-3 lg:grid-cols-6">
        <div className="border-b border-r border-line p-3.5 sm:p-4 lg:border-b-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label={`Спенд + комиссия ${draft.cardFeePct}%`}
              hint="Расход в Meta Ads плюс комиссия платёжной карты сверху."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-ink tabular-nums sm:text-2xl">
            {usdSmart(total.spendWithFeeUsdCents)}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            Meta: {usdSmart(total.spendUsdCents)} · комиссия: {usdSmart(total.spendFeeUsdCents)}
          </div>
        </div>

        <div className="border-b border-line p-3.5 sm:border-r sm:p-4 lg:border-b-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label="Триалы и цена"
              hint="Количество купленных триалов и средняя цена 1-го триала = (спенд + комиссия) / триалы."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-ink tabular-nums sm:text-2xl">
            {total.trials.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            цена: {usd(total.costPerTrialUsdCents, true)}
            {total.trialRefunded > 0 ? ` · возвраты: ${total.trialRefunded}` : ""}
          </div>
        </div>

        <div className="border-b border-r border-line p-3.5 sm:p-4 lg:border-b-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label="1-е подписки"
              hint="Первое полное ежемесячное списание (~$40) после окончания триала. Цена = (спенд + комиссия) / кол-во 1-х подписок."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-ink tabular-nums sm:text-2xl">
            {total.steps[1].actualCount.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            цена: {usd(total.costPerR1UsdCents, true)} · {pctLabel(total.r1ConvPct)}
          </div>
        </div>

        <div className="border-b border-line p-3.5 sm:border-r sm:p-4 lg:border-b-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label="Выручка с апселов"
              hint="Сумма оплаченных и невозвращённых апселов, привязанных к триалам выбранных когорт."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-ink tabular-nums sm:text-2xl">
            {usdSmart(total.upsellUsdCents)}
          </div>
          <div className="mt-0.5 text-[11px] text-muted tabular-nums">
            {total.upsells.toLocaleString()} шт · {pctLabel(total.upsellConvPct)}
          </div>
        </div>

        <div className="border-r border-line p-3.5 sm:p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label="Фактическая выручка"
              hint="Все реально полученные оплаты (триалы + апселы + 1–6-я подписки и далее) по выбранную дату среза."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-brand tabular-nums sm:text-2xl">
            {usdSmart(total.factTotalUsdCents)}
          </div>
          <div className="mt-0.5 text-[11px] tabular-nums text-muted">
            {total.factProfitUsdCents === null ? (
              "прибыль: —"
            ) : (
              <span className={total.factProfitUsdCents >= 0 ? "font-semibold text-emerald-700 dark:text-emerald-300" : "font-semibold text-rose-600 dark:text-rose-400"}>
                {usdSigned(total.factProfitUsdCents)}
              </span>
            )}
            {total.factRoasPct !== null ? ` · ROAS ${pctLabel(total.factRoasPct, 0)}` : ""}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            <HintLabel
              label="Прогноз до 6-й подписки"
              hint="Фактические оплаты по созревшим месяцам плюс плановые доборы по ещё не созревшим подпискам."
            />
          </div>
          <div className="mt-1 text-xl font-black tracking-tight text-ink tabular-nums sm:text-2xl">
            {usdSmart(total.forecastTotalUsdCents)}
          </div>
          <div className="mt-0.5 text-[11px] tabular-nums text-muted">
            {total.forecastProfitUsdCents === null ? (
              "прибыль: —"
            ) : (
              <span className={total.forecastProfitUsdCents >= 0 ? "font-semibold text-emerald-700 dark:text-emerald-300" : "font-semibold text-rose-600 dark:text-rose-400"}>
                {usdSigned(total.forecastProfitUsdCents)}
              </span>
            )}
            {total.forecastPaybackMonth ? ` · окупаемость: ${total.forecastPaybackMonth}-я подп.` : ""}
          </div>
        </div>
      </div>

      {/* Main Matrix Table Card */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Период:</span>
            <div className="inline-flex gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
              {(
                [
                  ["month", "По месяцам"],
                  ["week", "По неделям"],
                  ["day", "По дням"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setGroupBy(id);
                    setExpandedKey(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    groupBy === id ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="inline-flex gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
              <button
                type="button"
                onClick={() => setDetailed(false)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  !detailed ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                Компактно
              </button>
              <button
                type="button"
                onClick={() => setDetailed(true)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  detailed ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                Подробно
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncSpend}
              disabled={isSyncing}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface-3 disabled:opacity-60"
            >
              {isSyncing ? "Синхронизация…" : "Обновить спенд Meta"}
            </button>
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
            Когорты: <strong className="text-ink">{dataset.rangeFrom} → {dataset.rangeTo}</strong> · данные по состоянию на{" "}
            <strong className="text-ink">{dataset.asOfDay}</strong>
            {syncMessage && (
              <span className={`ml-2 font-semibold ${syncMessage.kind === "ok" ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600"}`}>
                · {syncMessage.text}
              </span>
            )}
          </span>
          <span className="text-[11px]">
            Спенд Meta: {dataset.spendDaysSynced}/{dataset.spendDaysTotal} дней · обновлено: {formatSyncTime(dataset.spendLastSyncedAt)} · нажмите на строку для разбора по месяцам
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-xs tabular-nums">
            <thead>
              <tr>
                <th colSpan={2} className="border-b border-r-2 border-line bg-surface-2 px-2.5 py-1.5 text-left text-[10px] font-extrabold uppercase tracking-wider text-muted">
                  Когорта
                </th>
                <th colSpan={detailed ? 2 : 1} className="border-b border-r-2 border-line bg-rose-500/10 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Расход Meta
                </th>
                <th colSpan={detailed ? 6 : 4} className="border-b border-r-2 border-line bg-brand/10 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-brand">
                  Триалы и апселы
                </th>
                <th colSpan={4} className="border-b border-r-2 border-line bg-emerald-500/10 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  1-я подписка (первое списание ~$40)
                </th>
                <th colSpan={5} className="border-b border-r-2 border-line bg-purple-500/10 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  Продления: 2-я — 6-я подписка (факт vs план)
                </th>
                <th colSpan={detailed ? 5 : 4} className="border-b border-line bg-sky-500/10 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  Итого и окупаемость
                </th>
              </tr>
              <tr>
                <th className="sticky left-0 z-20 border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-left text-[11px] font-bold text-muted">
                  Период
                </th>
                <th className="border-b-2 border-r-2 border-line bg-surface px-2.5 py-2.5 text-left text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Зрелость"
                    hint="Сколько циклов ежемесячных списаний уже прошло для триалов этой когорты на дату среза."
                  />
                </th>

                {detailed && (
                  <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                    <HintLabel
                      label="Спенд Meta"
                      hint="Чистый расход рекламных кабинетов Meta Ads без учёта комиссии карты."
                    />
                  </th>
                )}
                <th className="border-b-2 border-r-2 border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label={`Спенд + комиссия ${draft.cardFeePct}%`}
                    hint={`Спенд Meta × (1 + ${draft.cardFeePct}%). Именно эта сумма используется в цене триала, подписки и прибыли.`}
                  />
                </th>

                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Триалы"
                    hint="Количество оплаченных триалов, купленных за этот календарный период."
                  />
                </th>
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Цена 1-го триала"
                    hint="Спенд с комиссией ÷ количество триалов."
                  />
                </th>
                {detailed && (
                  <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                    <HintLabel
                      label="Выручка с триалов"
                      hint="Сумма невозвращённых платежей за сам триал (~$0.99)."
                    />
                  </th>
                )}
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Апселы"
                    hint="Количество купленных и невозвращённых апселов, привязанных к триалам этой когорты."
                  />
                </th>
                {detailed && (
                  <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                    <HintLabel
                      label="Конверсия в апсел"
                      hint="Доля триалов этой когорты, купивших апсел (апселы ÷ триалы)."
                    />
                  </th>
                )}
                <th className="border-b-2 border-r-2 border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Выручка с апселов"
                    hint="Фактическая сумма в USD от невозвращённых апселов этой когорты."
                  />
                </th>

                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="1-я подписка, шт"
                    hint="Количество пользователей этой когорты, оплативших первое полное месячное списание после триала."
                  />
                </th>
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Цена 1-й подписки"
                    hint="Спенд с комиссией ÷ количество оплаченных 1-х подписок."
                  />
                </th>
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Конверсия в 1-ю подписку"
                    hint="Доля триалов, перешедших в 1-ю полную подписку. Для незрелых когорт ниже показана доля от уже созревших триалов."
                  />
                </th>
                <th className="border-b-2 border-r-2 border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Выручка с 1-й подписки"
                    hint="Сумма оплаченных и невозвращённых 1-х полных списаний (~$40 за подписку)."
                  />
                </th>

                {PREDICTS_RETENTION_KEYS.map((rk, i) => (
                  <th
                    key={rk}
                    className={`border-b-2 border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted ${
                      i === 4 ? "border-r-2" : "border-r"
                    }`}
                  >
                    <HintLabel
                      label={`${RETENTION_LABELS[rk].short} (${draft.retentionPct[rk]}%)`}
                      hint={RETENTION_LABELS[rk].hint}
                    />
                  </th>
                ))}

                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Фактическая выручка"
                    hint="Сумма всех фактически полученных платежей этой когорты (триалы + апселы + 1–6-я подписки и далее)."
                  />
                </th>
                {detailed && (
                  <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                    <HintLabel
                      label="Плановая выручка"
                      hint="Триалы + апселы + фактическая 1-я подписка + плановые 2–6-я подписки по заданным %."
                    />
                  </th>
                )}
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Прогнозная выручка"
                    hint="Созревшие подписки берутся по факту, несозревшие — как максимум из факта и плана."
                  />
                </th>
                <th className="border-b-2 border-r border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Прибыль: факт / прогноз"
                    hint="Выручка минус (спенд Meta + комиссия карты)."
                  />
                </th>
                <th className="border-b-2 border-line bg-surface px-2.5 py-2.5 text-right text-[11px] font-bold text-muted">
                  <HintLabel
                    label="Окупаемость / доля спенда"
                    hint="Сверху: фактический и прогнозный ROAS (выручка ÷ спенд с комиссией). Снизу: какая доля фактической выручки ушла на спенд."
                  />
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={colSpanAll} className="px-4 py-10 text-center text-sm text-muted">
                    Нет данных за выбранный период.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isOpen = expandedKey === row.key;
                  const mat = maturityPill(row);

                  return (
                    <Fragment key={row.key}>
                      <tr
                        onClick={() => setExpandedKey(isOpen ? null : row.key)}
                        className={`group cursor-pointer transition-colors ${isOpen ? "bg-brand/5" : "hover:bg-surface-2/60"}`}
                      >
                        <td
                          className={`sticky left-0 z-10 border-b border-r border-line px-2.5 py-2.5 text-left ${
                            isOpen ? "bg-surface-2" : "bg-surface group-hover:bg-surface-2"
                          }`}
                        >
                          <div className="flex min-w-[130px] items-center gap-1.5">
                            <span className={`text-[10px] text-muted-2 transition-transform ${isOpen ? "rotate-90 text-brand" : ""}`} aria-hidden="true">
                              ▸
                            </span>
                            <div>
                              <div className="font-bold text-ink">{row.label}</div>
                              {!row.spendComplete && row.spendDaysTotal > 0 && (
                                <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  спенд загружен: {row.spendDaysSynced}/{row.spendDaysTotal} дн.
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="border-b border-r-2 border-line px-2.5 py-2.5 text-left">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold ${mat.cls}`}>
                            {mat.text}
                          </span>
                        </td>

                        {detailed && (
                          <td className="border-b border-r border-line px-2.5 py-2.5 text-right text-muted">
                            {usd(row.spendUsdCents)}
                          </td>
                        )}
                        <td className="border-b border-r-2 border-line px-2.5 py-2.5 text-right font-semibold text-ink">
                          {usd(row.spendWithFeeUsdCents)}
                        </td>

                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right">
                          <div className="font-semibold text-ink">{row.trials.toLocaleString()}</div>
                          {detailed && row.trialRefunded > 0 && (
                            <div className="text-[10px] text-rose-600">возвратов: {row.trialRefunded}</div>
                          )}
                        </td>
                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right">
                          {usd(row.costPerTrialUsdCents, true)}
                        </td>
                        {detailed && (
                          <td className="border-b border-r border-line px-2.5 py-2.5 text-right text-muted">
                            {usd(row.trialUsdCents)}
                          </td>
                        )}
                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right">
                          <div className="font-semibold text-ink">{row.upsells.toLocaleString()}</div>
                          {!detailed && (
                            <div className="text-[10px] text-muted">{pctLabel(row.upsellConvPct)}</div>
                          )}
                        </td>
                        {detailed && (
                          <td className="border-b border-r border-line px-2.5 py-2.5 text-right text-muted">
                            {pctLabel(row.upsellConvPct)}
                          </td>
                        )}
                        <td className="border-b border-r-2 border-line px-2.5 py-2.5 text-right font-semibold text-ink">
                          {usd(row.upsellUsdCents)}
                        </td>

                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right font-semibold text-ink">
                          {row.steps[1].actualCount.toLocaleString()}
                        </td>
                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right">
                          {usd(row.costPerR1UsdCents, true)}
                        </td>
                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right">
                          <div className="font-semibold text-ink">{pctLabel(row.r1ConvPct)}</div>
                          {row.steps[1].maturedPct < 99 && (
                            <div className="text-[10px] text-muted">из созревших: {pctLabel(row.r1MaturedConvPct)}</div>
                          )}
                        </td>
                        <td className="border-b border-r-2 border-line px-2.5 py-2.5 text-right font-semibold text-ink">
                          {usd(row.steps[1].actualUsdCents)}
                        </td>

                        {([2, 3, 4, 5, 6] as const).map((stepNum, idx) => {
                          const st = row.steps[stepNum];
                          return (
                            <td
                              key={stepNum}
                              className={`border-b border-line px-2.5 py-2 text-right ${idx === 4 ? "border-r-2" : "border-r"}`}
                            >
                              {st.status === "pending" && st.actualCount === 0 ? (
                                <div>
                                  <div className="text-muted-2">—</div>
                                  <div className="text-[10px] text-muted-2">
                                    план: {usd(st.planUsdCents)}
                                    {detailed && st.planCount !== null ? ` (${countFmt(st.planCount)} шт)` : ""}
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <div className={`font-bold ${stepTone(st)}`}>
                                    {usd(st.actualUsdCents)}{" "}
                                    <span className="text-[10px] font-normal text-muted">
                                      ({st.actualCount} шт{st.actualPctOfR1 !== null ? ` · ${st.actualPctOfR1.toFixed(0)}%` : ""})
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-muted">
                                    план: {usd(st.planUsdCents)}
                                    {detailed && st.deltaUsdCents !== null ? (
                                      <span className={`ml-1 font-semibold ${stepTone(st)}`}>
                                        {usdSigned(st.deltaUsdCents)}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}

                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right font-extrabold text-brand">
                          {usd(row.factTotalUsdCents)}
                        </td>
                        {detailed && (
                          <td className="border-b border-r border-line px-2.5 py-2.5 text-right text-muted">
                            {usd(row.planTotalUsdCents)}
                          </td>
                        )}
                        <td className="border-b border-r border-line px-2.5 py-2.5 text-right font-bold text-ink">
                          {usd(row.forecastTotalUsdCents)}
                        </td>
                        <td className="border-b border-r border-line px-2.5 py-2 text-right">
                          <div className={row.factProfitUsdCents === null ? "text-muted" : row.factProfitUsdCents >= 0 ? "font-bold text-emerald-700 dark:text-emerald-300" : "font-bold text-rose-600 dark:text-rose-400"}>
                            {usdSigned(row.factProfitUsdCents)}
                          </div>
                          <div className="text-[10px] text-muted">
                            прогноз: {usdSigned(row.forecastProfitUsdCents)}
                          </div>
                        </td>
                        <td className="border-b border-line px-2.5 py-2 text-right">
                          <div className="font-bold text-ink">
                            {pctLabel(row.factRoasPct, 0)}{" "}
                            <span className="text-[10px] font-normal text-muted">
                              / {pctLabel(row.forecastRoasPct, 0)}
                            </span>
                          </div>
                          <div className="text-[10px] text-muted">
                            доля спенда: {pctLabel(row.spendToFactRevPct, 0)}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={colSpanAll} className="whitespace-normal border-b border-line bg-surface-2/40 p-4">
                            <CohortWaterfallDrawer row={row} feePct={draft.cardFeePct} asOfDay={dataset.asOfDay} />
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
                <td className="sticky left-0 z-10 border-t-2 border-r border-line bg-surface-2 px-2.5 py-2.5 text-left">
                  {total.label}
                </td>
                <td className="border-t-2 border-r-2 border-line px-2.5 py-2.5 text-left text-[11px] font-semibold text-muted">
                  LTV {usd(total.ltvFactUsdCents, true)} / {usd(total.ltvForecastUsdCents, true)}
                </td>
                {detailed && (
                  <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.spendUsdCents)}</td>
                )}
                <td className="border-t-2 border-r-2 border-line px-2.5 py-2.5 text-right">{usd(total.spendWithFeeUsdCents)}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{total.trials.toLocaleString()}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.costPerTrialUsdCents, true)}</td>
                {detailed && (
                  <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.trialUsdCents)}</td>
                )}
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{total.upsells.toLocaleString()}</td>
                {detailed && (
                  <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{pctLabel(total.upsellConvPct)}</td>
                )}
                <td className="border-t-2 border-r-2 border-line px-2.5 py-2.5 text-right">{usd(total.upsellUsdCents)}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{total.steps[1].actualCount.toLocaleString()}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.costPerR1UsdCents, true)}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{pctLabel(total.r1ConvPct)}</td>
                <td className="border-t-2 border-r-2 border-line px-2.5 py-2.5 text-right">{usd(total.steps[1].actualUsdCents)}</td>
                {([2, 3, 4, 5, 6] as const).map((stepNum, idx) => {
                  const st = total.steps[stepNum];
                  return (
                    <td key={stepNum} className={`border-t-2 border-line px-2.5 py-2 text-right ${idx === 4 ? "border-r-2" : "border-r"}`}>
                      <div>{usd(st.actualUsdCents)}</div>
                      <div className="text-[10px] font-semibold text-muted">план: {usd(st.planUsdCents)}</div>
                    </td>
                  );
                })}
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right text-brand">{usd(total.factTotalUsdCents)}</td>
                {detailed && (
                  <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.planTotalUsdCents)}</td>
                )}
                <td className="border-t-2 border-r border-line px-2.5 py-2.5 text-right">{usd(total.forecastTotalUsdCents)}</td>
                <td className="border-t-2 border-r border-line px-2.5 py-2 text-right">
                  <div>{usdSigned(total.factProfitUsdCents)}</div>
                  <div className="text-[10px] font-semibold text-muted">прогноз: {usdSigned(total.forecastProfitUsdCents)}</div>
                </td>
                <td className="border-t-2 border-line px-2.5 py-2 text-right">
                  <div>{pctLabel(total.factRoasPct, 0)} / {pctLabel(total.forecastRoasPct, 0)}</div>
                  <div className="text-[10px] font-semibold text-muted">доля спенда: {pctLabel(total.spendToFactRevPct, 0)}</div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-line bg-surface-2/30 px-4 py-3 text-[11px] text-muted sm:grid-cols-2 sm:gap-6 sm:px-5">
          <p>
            <strong className="text-ink">Формулы:</strong> спенд с комиссией = <code className="rounded bg-surface-3 px-1 font-mono text-[10px] text-ink">Meta × (1 + {draft.cardFeePct}%)</code>.
            План на 2–6-ю подписку считается как <code className="rounded bg-surface-3 px-1 font-mono text-[10px] text-ink">выручка с 1-х подписок × план %</code> (и количество <code className="rounded bg-surface-3 px-1 font-mono text-[10px] text-ink">1-е подписки × план %</code>).
            Итоговая выручка включает триалы, апселы (привязаны по пользователю к последнему триалу), 1–6-ю подписки и все последующие продления. Прогноз берёт факт для созревших подписок и <code className="rounded bg-surface-3 px-1 font-mono text-[10px] text-ink">max(факт, план)</code> для ещё не созревших.
          </p>
          <p>
            <strong className="text-ink">Учёт и возвраты:</strong> когорта привязана к дате покупки триала (UTC+3), все её апселы и продления тянутся к ней (срез на {dataset.asOfDay}).
            Спенд Meta хранится подённо в базе (<code className="rounded bg-surface-3 px-1 font-mono text-[10px] text-ink">ad_spend_daily</code>), поэтому доступна история старше 90 дней. Возвраты триалов, апселов и продлений вычитаются из выручки.
            Курсы: {dataset.usdPerEur} USD/EUR и {dataset.usdPerJpy} USD/JPY.
            {dataset.skippedCurrencies.length > 0 && (
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {" "}Валюты без курса (не вошли в USD): {dataset.skippedCurrencies.join(", ")}.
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
          aria-labelledby="predicts-csv-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCsvOpen(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h3 id="predicts-csv-title" className="text-sm font-extrabold text-ink">
                Предпросмотр CSV (UTF-8, «;» для Excel)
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

function CohortWaterfallDrawer({
  row,
  feePct,
  asOfDay,
}: {
  row: PredictsRow;
  feePct: number;
  asOfDay: string;
}) {
  const spend = row.spendWithFeeUsdCents;
  const maxCum = Math.max(
    spend ?? 0,
    row.forecastTotalUsdCents,
    row.planTotalUsdCents,
    row.factTotalUsdCents,
    100,
  );
  const baseRev = row.trialUsdCents + row.upsellUsdCents;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-ink">
            Разбор когорты «{row.label}» по подпискам (1-я — 6-я)
          </h3>
          <p className="text-[11px] text-muted">
            {row.fromDay} → {row.toDay} · по состоянию на {asOfDay} · спенд Meta {usd(row.spendUsdCents)} + комиссия {feePct}% ({usd(row.spendFeeUsdCents)}) = <strong className="text-ink">{usd(spend)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-lg border border-line bg-surface px-2.5 py-1">
            LTV факт: <strong className="text-ink">{usd(row.ltvFactUsdCents, true)}</strong> · прогноз: <strong className="text-ink">{usd(row.ltvForecastUsdCents, true)}</strong>
          </span>
          {row.renewalRefunded > 0 && (
            <span className="rounded-lg bg-rose-500/10 px-2 py-1 font-semibold text-rose-600">
              возвраты продлений: {row.renewalRefunded}
            </span>
          )}
          {row.renewalFailed > 0 && (
            <span className="rounded-lg bg-amber-500/15 px-2 py-1 font-semibold text-amber-800 dark:text-amber-300">
              ошибки продлений: {row.renewalFailed}
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full whitespace-nowrap text-xs tabular-nums">
          <thead className="border-b border-line bg-surface-2/60 text-[10.5px] font-bold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-3 py-2 text-left">Этап</th>
              <th className="px-3 py-2 text-left">Зрелость</th>
              <th className="px-3 py-2 text-right">План, % от 1-й</th>
              <th className="px-3 py-2 text-right">План (шт / $)</th>
              <th className="px-3 py-2 text-right">Факт (шт / $)</th>
              <th className="px-3 py-2 text-right">Факт, % от 1-й</th>
              <th className="px-3 py-2 text-right">Отклонение (шт / $ / п.п.)</th>
              <th className="px-3 py-2 text-right">Накопленная выручка (факт / план)</th>
              <th className="px-3 py-2 text-right">Накопленная прибыль (факт / план)</th>
              <th className="px-3 py-2 text-right min-w-[130px]">Окупаемость</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line/70">
              <td className="px-3 py-2 font-bold text-ink">Триалы + Апселы</td>
              <td className="px-3 py-2 text-muted">100%</td>
              <td className="px-3 py-2 text-right text-muted">—</td>
              <td className="px-3 py-2 text-right text-muted">—</td>
              <td className="px-3 py-2 text-right font-semibold text-ink">
                {row.trials} триалов / {row.upsells} апселов · {usd(baseRev)}
              </td>
              <td className="px-3 py-2 text-right text-muted">—</td>
              <td className="px-3 py-2 text-right text-muted">—</td>
              <td className="px-3 py-2 text-right">{usd(baseRev)}</td>
              <td className="px-3 py-2 text-right text-muted">
                {spend === null ? "—" : usdSigned(baseRev - spend)}
              </td>
              <td className="px-3 py-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (baseRev / maxCum) * 100)}%` }} />
                </div>
              </td>
            </tr>

            {PREDICTS_STEPS.map((stepNum) => {
              const st = row.steps[stepNum];
              const h = row.horizons[stepNum - 1]!;
              const statusText =
                st.status === "matured"
                  ? "Созрело (100%)"
                  : st.status === "partial"
                    ? `В процессе (${Math.round(st.maturedPct)}%)`
                    : "Прогноз (0%)";
              const statusCls =
                st.status === "matured"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : st.status === "partial"
                    ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    : "bg-surface-3 text-muted";
              const roasBar = Math.min(100, (h.cumForecastRevUsdCents / maxCum) * 100);
              const factBar = Math.min(100, (h.cumFactRevUsdCents / maxCum) * 100);
              const spendMark = spend !== null && spend > 0 ? Math.min(100, (spend / maxCum) * 100) : null;

              return (
                <tr key={stepNum} className="border-b border-line/60 last:border-0">
                  <td className="px-3 py-2 font-bold text-ink">
                    {stepNum}-я подписка <span className="font-normal text-muted">(месяц {stepNum})</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusCls}`}>{statusText}</span>
                  </td>
                  <td className="px-3 py-2 text-right text-muted">
                    {st.planPctOfR1 === null ? "база" : `${st.planPctOfR1}%`}
                  </td>
                  <td className="px-3 py-2 text-right text-muted">
                    {stepNum === 1 ? "—" : `${countFmt(st.planCount)} шт · ${usd(st.planUsdCents)}`}
                  </td>
                  <td className={`px-3 py-2 text-right font-semibold ${stepNum === 1 ? "text-ink" : stepTone(st)}`}>
                    {st.actualCount} шт · {usd(st.actualUsdCents)}
                  </td>
                  <td className="px-3 py-2 text-right text-muted">
                    {stepNum === 1 ? "100%" : pctLabel(st.actualPctOfR1)}
                  </td>
                  <td className={`px-3 py-2 text-right font-semibold ${stepNum === 1 ? "text-muted" : stepTone(st)}`}>
                    {stepNum === 1
                      ? "—"
                      : `${st.deltaCount !== null ? (st.deltaCount >= 0 ? "+" : "−") + countFmt(Math.abs(st.deltaCount)) : "—"} / ${usdSigned(st.deltaUsdCents)} / ${ppSigned(st.deltaPctPoints)}`}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className="font-semibold text-ink">{usd(h.cumFactRevUsdCents)}</span>
                    <span className="text-muted"> / {usd(h.cumPlanRevUsdCents)}</span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={h.cumFactProfitUsdCents === null ? "text-muted" : h.cumFactProfitUsdCents >= 0 ? "font-bold text-emerald-700 dark:text-emerald-300" : "font-semibold text-rose-600 dark:text-rose-400"}>
                      {usdSigned(h.cumFactProfitUsdCents)}
                    </span>
                    <span className="text-muted"> / {usdSigned(h.cumPlanProfitUsdCents)}</span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                        <div className="absolute inset-y-0 left-0 bg-purple-500/35" style={{ width: `${roasBar}%` }} />
                        <div className="absolute inset-y-0 left-0 bg-brand" style={{ width: `${factBar}%` }} />
                        {spendMark !== null && (
                          <div className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${spendMark}%` }} title={`Спенд + комиссия: ${usd(spend)}`} />
                        )}
                      </div>
                      <span className="w-10 text-right text-[10.5px] font-bold text-ink">
                        {pctLabel(h.cumFactRoasPct, 0)}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}

            {row.extraRenewalCount > 0 && (
              <tr className="border-t border-line bg-surface-2/30">
                <td className="px-3 py-2 font-bold text-ink">7-я подписка и далее</td>
                <td className="px-3 py-2 text-muted">Доп. продления</td>
                <td className="px-3 py-2 text-right text-muted">—</td>
                <td className="px-3 py-2 text-right text-muted">—</td>
                <td className="px-3 py-2 text-right font-semibold text-ink">
                  {row.extraRenewalCount} шт · {usd(row.extraRenewalUsdCents)}
                </td>
                <td className="px-3 py-2 text-right text-muted">—</td>
                <td className="px-3 py-2 text-right text-muted">—</td>
                <td className="px-3 py-2 text-right font-bold text-ink">{usd(row.factTotalUsdCents)}</td>
                <td className="px-3 py-2 text-right font-bold text-ink">{usdSigned(row.factProfitUsdCents)}</td>
                <td className="px-3 py-2 text-right font-bold text-ink">{pctLabel(row.factRoasPct, 0)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
