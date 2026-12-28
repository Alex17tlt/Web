"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  preset: string | null;
  fromKey: string;
  toKey: string;
  asOfDay: string;
  todayKey: string;
  activeFlow: string;
  isCustom: boolean;
};

const PRESETS = [
  { id: "3m", label: "3 мес" },
  { id: "6m", label: "6 мес" },
  { id: "ytd", label: "Этот год" },
  { id: "all", label: "Всё время" },
] as const;

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function buildUrl(params: {
  flow: string;
  range?: string | null;
  from?: string;
  to?: string;
  asOf?: string;
  todayKey: string;
}) {
  const p = new URLSearchParams();
  if (params.flow && params.flow !== "all") p.set("flow", params.flow);
  if (params.range && params.range !== "6m") p.set("range", params.range);
  if (params.from) p.set("from", params.from);
  if (params.to) p.set("to", params.to);
  if (params.asOf && params.asOf !== params.todayKey) p.set("asOf", params.asOf);
  const q = p.toString();
  return q ? `/funnel/predicts?${q}` : "/funnel/predicts";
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
  return parseKey(monthKey.slice(0, 7) + "-01").toLocaleDateString("ru", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function dayLabel(key: string) {
  return parseKey(key).toLocaleDateString("ru", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shortDayLabel(key: string) {
  return parseKey(key).toLocaleDateString("ru", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function fullDayLabel(key: string) {
  return parseKey(key).toLocaleDateString("ru", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function monthCells(monthKey: string) {
  const first = parseKey(monthKey.slice(0, 7) + "-01");
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day++) {
    cells.push(toKey(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), day))));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function ordered(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

function firstOfMonthOffset(todayKey: string, monthsBack: number) {
  const [y, m] = todayKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - monthsBack, 1)).toISOString().slice(0, 10);
}

export function PredictsDateFilter({
  preset,
  fromKey,
  toKey: committedToKey,
  asOfDay,
  todayKey,
  activeFlow,
  isCustom,
}: Props) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(false);
  const [showAsOf, setShowAsOf] = useState(false);

  const [fromInput, setFromInput] = useState(fromKey);
  const [toInput, setToInput] = useState(committedToKey);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [month, setMonth] = useState(() => shiftMonth((committedToKey || fromKey || todayKey).slice(0, 7) + "-01", -1));
  const [asOfMonth, setAsOfMonth] = useState(asOfDay.slice(0, 7) + "-01");
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const apply = () => setWide(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  const visibleMonth = wide ? month : shiftMonth(month, 1);
  const nextMonth = shiftMonth(visibleMonth, 1);
  const lastVisible = wide ? nextMonth : visibleMonth;
  const canNext = lastVisible.slice(0, 7) < todayKey.slice(0, 7);
  const canNextAsOf = asOfMonth.slice(0, 7) < todayKey.slice(0, 7);

  const [committedStart, committedEnd] = ordered(fromInput, toInput);
  const [start, end] =
    anchor && hover && hover <= todayKey ? ordered(anchor, hover) : [committedStart, committedEnd];

  const pendingLabel =
    committedStart === committedEnd
      ? dayLabel(committedStart)
      : `${shortDayLabel(committedStart)} – ${dayLabel(committedEnd)}`;

  const displayRange =
    fromKey === committedToKey
      ? dayLabel(fromKey)
      : `${fromKey} → ${committedToKey} (UTC+3)`;

  function go(params: { range?: string | null; from?: string; to?: string; asOf?: string }) {
    router.push(
      buildUrl({
        flow: activeFlow,
        range: params.range,
        from: params.from,
        to: params.to,
        asOf: params.asOf ?? asOfDay,
        todayKey,
      }),
    );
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

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const [from, to] = ordered(fromInput, toInput);
    setShowCustom(false);
    go({ from, to });
  }

  function pickAsOf(day: string) {
    if (day > todayKey) return;
    setShowAsOf(false);
    go({
      range: isCustom ? null : preset,
      from: isCustom ? fromKey : undefined,
      to: isCustom ? committedToKey : undefined,
      asOf: day,
    });
  }

  function applyQuick(from: string, to: string) {
    setAnchor(null);
    setHover(null);
    setFromInput(from);
    setToInput(to);
    setShowCustom(false);
    go({ from, to });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1 text-xs">
          {PRESETS.map((p) => {
            const isActive = !isCustom && preset === p.id;
            return (
              <a
                key={p.id}
                href={buildUrl({ flow: activeFlow, range: p.id, asOf: asOfDay, todayKey })}
                onClick={(e) => {
                  e.preventDefault();
                  setShowCustom(false);
                  setShowAsOf(false);
                  go({ range: p.id });
                }}
                className={`rounded-xl px-3 py-1.5 font-bold transition-all ${
                  isActive
                    ? "bg-surface text-ink shadow-sm"
                    : "text-muted hover:bg-surface-3/60 hover:text-ink"
                }`}
              >
                {p.label}
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setShowAsOf(false);
              setShowCustom((prev) => !prev);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold transition-all ${
              isCustom || showCustom
                ? "bg-brand text-white shadow-sm"
                : "text-muted hover:bg-surface-3/60 hover:text-ink"
            }`}
            aria-expanded={showCustom}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Выбрать период</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-surface-2/60 px-3 py-1.5 text-xs text-muted shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              Когорты: <strong className="font-semibold text-ink">{displayRange}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowCustom(false);
              setShowAsOf((prev) => !prev);
            }}
            aria-expanded={showAsOf}
            title="Зафиксировать оплаты и зрелость подписок на выбранную дату (например, на 1 мая)"
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              asOfDay !== todayKey || showAsOf
                ? "border-brand/40 bg-brand/10 text-brand"
                : "border-line bg-surface-2/60 text-muted hover:bg-surface-3 hover:text-ink"
            }`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
              Срез на: <strong className="font-extrabold text-ink">{asOfDay === todayKey ? `сегодня (${asOfDay})` : asOfDay}</strong>
            </span>
          </button>

          {asOfDay !== todayKey && (
            <button
              type="button"
              onClick={() => pickAsOf(todayKey)}
              className="rounded-xl border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-muted transition hover:bg-surface-3 hover:text-ink"
              title="Вернуть срез на сегодня"
            >
              Сбросить срез
            </button>
          )}
        </div>
      </div>

      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="rounded-2xl border border-line bg-surface p-3 shadow-soft sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </span>
              <span>Выберите период когорт (UTC+3)</span>
            </div>
            <div className="text-sm font-extrabold text-ink">{pendingLabel}</div>
          </div>
          <p className="mt-2 text-xs text-muted">
            {anchor ? "Теперь выберите конечный день." : "Нажмите день начала, затем день конца. Ограничения в 90 дней нет — спенд хранится в базе."}
          </p>

          <div className="mt-3 flex items-start gap-1 sm:gap-2">
            <MonthNav label="Предыдущий месяц" onClick={() => setMonth((current) => shiftMonth(current, -1))} />
            <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2 sm:gap-6">
              <MonthGrid month={visibleMonth} start={start} end={end} todayKey={todayKey} onPick={pick} onHover={setHover} />
              <div className="hidden sm:block">
                <MonthGrid month={nextMonth} start={start} end={end} todayKey={todayKey} onPick={pick} onHover={setHover} />
              </div>
            </div>
            <MonthNav label="Следующий месяц" forward disabled={!canNext} onClick={() => canNext && setMonth((current) => shiftMonth(current, 1))} />
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
              <span className="text-muted-2">Быстро:</span>
              <button
                type="button"
                onClick={() => applyQuick(firstOfMonthOffset(todayKey, 1), todayKey)}
                className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink"
              >
                Текущий мес
              </button>
              <button
                type="button"
                onClick={() => {
                  const prevStart = firstOfMonthOffset(todayKey, 2);
                  const prevEnd = toKey(new Date(parseKey(firstOfMonthOffset(todayKey, 1)).getTime() - 86_400_000));
                  applyQuick(prevStart, prevEnd);
                }}
                className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink"
              >
                Прошлый мес
              </button>
              <button
                type="button"
                onClick={() => applyQuick(firstOfMonthOffset(todayKey, 3), todayKey)}
                className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink"
              >
                Последние 3 мес
              </button>
              <button
                type="button"
                onClick={() => applyQuick(`${todayKey.slice(0, 4)}-01-01`, todayKey)}
                className="rounded-lg bg-surface-2 px-2.5 py-1 font-medium transition hover:bg-surface-3 hover:text-ink"
              >
                С начала года
              </button>
            </div>
            <button type="submit" className="btn btn-primary btn-sm w-full text-xs font-bold sm:w-auto">
              Применить
            </button>
          </div>
        </form>
      )}

      {showAsOf && (
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-soft sm:max-w-md sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-ink">По состоянию на дату (UTC+3)</div>
              <p className="mt-0.5 text-[11px] text-muted">
                Показывает, сколько апсейлов и продлений пришло по выбранный день включительно (например, на 1 мая).
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2">
            <MonthNav label="Предыдущий месяц" onClick={() => setAsOfMonth((cur) => shiftMonth(cur, -1))} />
            <div className="min-w-0 flex-1">
              <MonthGrid
                month={asOfMonth}
                start={asOfDay}
                end={asOfDay}
                todayKey={todayKey}
                onPick={pickAsOf}
                onHover={() => {}}
              />
            </div>
            <MonthNav
              label="Следующий месяц"
              forward
              disabled={!canNextAsOf}
              onClick={() => canNextAsOf && setAsOfMonth((cur) => shiftMonth(cur, 1))}
            />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <button
              type="button"
              onClick={() => pickAsOf(todayKey)}
              className="rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-surface-3"
            >
              Сегодня ({todayKey})
            </button>
            <button
              type="button"
              onClick={() => setShowAsOf(false)}
              className="rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-bold text-muted hover:text-ink"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MonthNav({
  label,
  forward,
  disabled,
  onClick,
}: {
  label: string;
  forward?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-ink transition hover:border-brand/40 hover:bg-brand/10 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-surface-2 disabled:hover:text-ink"
    >
      <svg className={`h-4 w-4 ${forward ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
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
                  aria-hidden="true"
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
