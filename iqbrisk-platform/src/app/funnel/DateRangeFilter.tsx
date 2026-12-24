"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FunnelRange } from "@/lib/funnel";

type Props = {
  currentRange: FunnelRange | null;
  fromKey: string;
  toKey: string;
  activeFlow: string;
  activeCountry?: string;
  section: "funnel" | "revenue" | "members";
  revenueMode?: "cash" | "cohort";
  displayLabel: string;
  isCustom: boolean;
  todayKey: string;
  yesterdayKey: string;
  fromHour: number;
  toHour: number;
};

const PRESETS: { id: FunnelRange; label: string }[] = [
  { id: "today", label: "Сегодня" },
  { id: "yesterday", label: "Вчера" },
  { id: "7", label: "Последние 7 дней" },
  { id: "30", label: "Последние 30 дней" },
  { id: "all", label: "Всё время" },
];

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const START_HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const END_HOURS = Array.from({ length: 24 }, (_, hour) => hour + 1);

function hourClock(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function buildUrl(
  flow: string,
  country?: string,
  section: "funnel" | "revenue" | "members" = "funnel",
  range?: string,
  from?: string,
  to?: string,
  fromHour?: number,
  toHour?: number,
  revenueMode?: "cash" | "cohort",
) {
  const p = new URLSearchParams();
  if (flow && flow !== "all") p.set("flow", flow);
  if (country && country !== "all") p.set("country", country);
  if (section !== "funnel") p.set("section", section);
  if (section === "revenue" && revenueMode === "cohort") p.set("mode", "cohort");
  if (range && range !== "all") p.set("range", range);
  if (from) p.set("from", from);
  if (to) p.set("to", to);
  if (fromHour != null && toHour != null && !(fromHour === 0 && toHour === 24)) {
    p.set("fromHour", String(fromHour));
    p.set("toHour", String(toHour));
  }
  const q = p.toString();
  return q ? `/funnel?${q}` : "/funnel";
}

function parseKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function toKey(date: Date) {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

function shiftMonth(monthKey: string, delta: number) {
  const date = parseKey(monthKey.slice(0, 7) + "-01");
  date.setUTCMonth(date.getUTCMonth() + delta);
  return toKey(date);
}

function monthTitle(monthKey: string) {
  return parseKey(monthKey.slice(0, 7) + "-01").toLocaleDateString("ru", { month: "long", year: "numeric", timeZone: "UTC" });
}

function dayLabel(key: string) {
  return parseKey(key).toLocaleDateString("ru", { month: "short", day: "numeric", timeZone: "UTC" });
}

function fullDayLabel(key: string) {
  return parseKey(key).toLocaleDateString("ru", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Monday-first cells for one month. Empty slots pad the first and last week. */
function monthCells(monthKey: string) {
  const first = parseKey(monthKey.slice(0, 7) + "-01");
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day++) cells.push(toKey(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), day))));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function ordered(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

export function DateRangeFilter({
  currentRange,
  fromKey,
  toKey,
  activeFlow,
  activeCountry,
  section,
  revenueMode,
  displayLabel,
  isCustom,
  todayKey,
  yesterdayKey,
  fromHour,
  toHour,
}: Props) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(false);
  const [fromInput, setFromInput] = useState(fromKey || todayKey);
  const [toInput, setToInput] = useState(toKey || todayKey);
  const [fromHourInput, setFromHourInput] = useState(fromHour);
  const [toHourInput, setToHourInput] = useState(toHour);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [month, setMonth] = useState((fromKey || todayKey).slice(0, 7) + "-01");
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const apply = () => setWide(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const endMonth = (toKey || fromKey || todayKey).slice(0, 7) + "-01";
    setFromInput(fromKey || todayKey);
    setToInput(toKey || todayKey);
    setFromHourInput(fromHour);
    setToHourInput(toHour);
    setAnchor(null);
    setHover(null);
    setMonth(wide ? shiftMonth(endMonth, -1) : endMonth);
  }, [fromKey, toKey, fromHour, toHour, todayKey, wide]);

  const nextMonth = shiftMonth(month, 1);
  const lastVisible = wide ? nextMonth : month;
  const canNext = lastVisible.slice(0, 7) < todayKey.slice(0, 7);
  const [committedStart, committedEnd] = ordered(fromInput, toInput);
  const [start, end] = anchor && hover && hover <= todayKey ? ordered(anchor, hover) : [committedStart, committedEnd];
  const pendingHours = !(fromHourInput === 0 && toHourInput === 24);
  const pendingLabel = committedStart === committedEnd
    ? pendingHours
      ? `${dayLabel(committedStart)} ${hourClock(fromHourInput)} – ${hourClock(toHourInput)}`
      : dayLabel(committedStart)
    : pendingHours
      ? `${dayLabel(committedStart)} ${hourClock(fromHourInput)} – ${dayLabel(committedEnd)} ${hourClock(toHourInput)}`
      : `${dayLabel(committedStart)} – ${dayLabel(committedEnd)}`;

  function go(range?: string, from?: string, to?: string, nextFromHour?: number, nextToHour?: number) {
    router.push(buildUrl(activeFlow, activeCountry, section, range, from, to, nextFromHour, nextToHour, revenueMode));
  }

  function handleQuickSet(day: string) {
    setAnchor(null);
    setHover(null);
    setFromInput(day);
    setToInput(day);
    setFromHourInput(0);
    setToHourInput(24);
    setMonth(day.slice(0, 7) + "-01");
    go(undefined, day, day);
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fromInput || !toInput) return;
    const [from, to] = ordered(fromInput, toInput);
    go(undefined, from, to, fromHourInput, toHourInput);
  }

  function pick(day: string) {
    if (day > todayKey) return;
    if (!anchor) {
      setAnchor(day);
      setFromInput(day);
      setToInput(day);
      return;
    }
    const [from, to] = ordered(anchor, day);
    setFromInput(from);
    setToInput(to);
    setAnchor(null);
    setHover(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1 text-xs">
          {PRESETS.map((p) => {
            const isActive = !isCustom && currentRange === p.id;
            return (
              <a
                key={p.id}
                href={buildUrl(activeFlow, activeCountry, section, p.id, undefined, undefined, undefined, undefined, revenueMode)}
                onClick={(e) => {
                  e.preventDefault();
                  setShowCustom(false);
                  go(p.id);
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
            aria-expanded={showCustom}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Выбрать период</span>
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-surface-2/60 px-3 py-1.5 text-xs text-muted shadow-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>
            Период: <strong className="font-semibold text-ink">{displayLabel}</strong>
          </span>
        </div>
      </div>

      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="rounded-2xl border border-line bg-surface p-3 shadow-soft sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </span>
              <span>Выберите период и часы (UTC+3)</span>
            </div>
            <div className="text-sm font-extrabold text-ink">{pendingLabel}</div>
          </div>
          <p className="mt-2 text-xs text-muted">{anchor ? "Теперь выберите конечный день." : "Нажмите день начала, затем день конца."}</p>

          <div className="mt-3 flex items-start gap-1 sm:gap-2">
            <MonthNav label="Предыдущий месяц" onClick={() => setMonth((current) => shiftMonth(current, -1))} />
            <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2 sm:gap-6">
              <MonthGrid month={month} start={start} end={end} todayKey={todayKey} onPick={pick} onHover={setHover} />
              <div className="hidden sm:block">
                <MonthGrid month={nextMonth} start={start} end={end} todayKey={todayKey} onPick={pick} onHover={setHover} />
              </div>
            </div>
            <MonthNav label="Следующий месяц" forward disabled={!canNext} onClick={() => canNext && setMonth((current) => shiftMonth(current, 1))} />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
              С часа
              <select
                value={fromHourInput}
                onChange={(e) => setFromHourInput(Number(e.target.value))}
                className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-sm font-bold text-ink"
              >
                {START_HOURS.map((hour) => (
                  <option key={hour} value={hour}>{hourClock(hour)}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
              До часа
              <select
                value={toHourInput}
                onChange={(e) => setToHourInput(Number(e.target.value))}
                className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-sm font-bold text-ink"
              >
                {END_HOURS.map((hour) => (
                  <option key={hour} value={hour}>{hourClock(hour)}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-2 text-[11px] text-muted">До 24:00 — конец выбранного дня. Часы считаются в UTC+3.</p>

          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="text-muted-2">Быстро:</span>
              <button type="button" onClick={() => handleQuickSet(todayKey)} className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink">
                Сегодня
              </button>
              <button type="button" onClick={() => handleQuickSet(yesterdayKey)} className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink">
                Вчера
              </button>
            </div>
            <button type="submit" className="btn btn-primary btn-sm w-full text-xs font-bold sm:w-auto">
              Применить
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function MonthNav({ label, forward, disabled, onClick }: { label: string; forward?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-ink transition hover:border-brand/40 hover:bg-brand/10 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-surface-2 disabled:hover:text-ink"
    >
      <svg className={`h-4 w-4 ${forward ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
      </svg>
    </button>
  );
}

function MonthGrid({
  month,
  start,
  end,
  todayKey,
  onPick,
  onHover,
}: {
  month: string;
  start: string;
  end: string;
  todayKey: string;
  onPick: (day: string) => void;
  onHover: (day: string | null) => void;
}) {
  return (
    <div>
      <div className="mb-2 text-center text-sm font-extrabold text-ink">{monthTitle(month)}</div>
      <div className="grid grid-cols-7" onMouseLeave={() => onHover(null)}>
        {WEEKDAYS.map((name) => (
          <div key={name} className="pb-1 text-center text-[10px] font-bold uppercase tracking-wide text-muted-2">
            {name}
          </div>
        ))}
        {monthCells(month).map((day, index) => {
          if (!day) return <span key={`empty-${index}`} className="h-9" />;
          const future = day > todayKey;
          const isStart = day === start;
          const isEnd = day === end;
          const inRange = day >= start && day <= end;
          const single = start === end;
          return (
            <div key={day} className="relative h-9">
              {inRange && !single && (
                <span
                  aria-hidden
                  className={`absolute inset-y-1 bg-brand/15 ${isStart ? "left-1/2 right-0" : isEnd ? "left-0 right-1/2" : "inset-x-0"}`}
                />
              )}
              <button
                type="button"
                disabled={future}
                onClick={() => onPick(day)}
                onMouseEnter={() => onHover(future ? null : day)}
                aria-label={fullDayLabel(day)}
                aria-pressed={isStart || isEnd}
                className={`relative z-10 mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition ${
                  future
                    ? "cursor-not-allowed text-muted-2/50"
                    : isStart || isEnd
                      ? "bg-brand text-white shadow-sm"
                      : day === todayKey
                        ? "text-brand ring-1 ring-brand/40 hover:bg-brand/10"
                        : "text-ink hover:bg-brand/10"
                }`}
              >
                {Number(day.slice(8))}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
