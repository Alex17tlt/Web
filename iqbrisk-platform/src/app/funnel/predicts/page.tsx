import { Suspense } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { dayKey, utcToday } from "@/lib/funnel";
import { hasFunnelAccess } from "@/lib/funnel-access";
import { addDaysKey } from "@/lib/predicts-metrics";
import { earliestCheckoutDay, loadPredictsDataset } from "@/lib/predicts-report";
import { getPredictsSettings } from "@/lib/predicts-settings";
import { unlockPredicts } from "./actions";
import { PredictsDashboard } from "./PredictsDashboard";

export const dynamic = "force-dynamic";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isDay(v: string | undefined): v is string {
  return Boolean(v && DAY_RE.test(v));
}

function buildPredictsUrl(params: {
  flow?: string;
  range?: string;
  from?: string;
  to?: string;
  asOf?: string;
}) {
  const p = new URLSearchParams();
  if (params.flow && params.flow !== "all") p.set("flow", params.flow);
  if (params.range && params.range !== "6m") p.set("range", params.range);
  if (params.from) p.set("from", params.from);
  if (params.to) p.set("to", params.to);
  if (params.asOf) p.set("asOf", params.asOf);
  const q = p.toString();
  return q ? `/funnel/predicts?${q}` : "/funnel/predicts";
}

function resolvePredictsRange(params: {
  range?: string;
  from?: string;
  to?: string;
  asOf?: string;
  todayKey: string;
}) {
  const { todayKey } = params;
  const asOfDay = isDay(params.asOf) && params.asOf <= todayKey ? params.asOf : todayKey;

  if (isDay(params.from) && isDay(params.to)) {
    const [fromKey, toKey] = params.from <= params.to ? [params.from, params.to] : [params.to, params.from];
    return {
      preset: null as string | null,
      fromKey,
      toKey: toKey > todayKey ? todayKey : toKey,
      asOfDay,
      isCustom: true,
    };
  }

  const preset = params.range === "3m" || params.range === "ytd" || params.range === "all" ? params.range : "6m";

  if (preset === "3m") {
    const [y, m] = todayKey.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 3, 1)).toISOString().slice(0, 10);
    return { preset, fromKey: start, toKey: todayKey, asOfDay, isCustom: false };
  }
  if (preset === "ytd") {
    return { preset, fromKey: `${todayKey.slice(0, 4)}-01-01`, toKey: todayKey, asOfDay, isCustom: false };
  }
  if (preset === "all") {
    const earliest = earliestCheckoutDay();
    const fallback = addDaysKey(todayKey, -180);
    return { preset, fromKey: earliest && earliest <= todayKey ? earliest : fallback, toKey: todayKey, asOfDay, isCustom: false };
  }

  // Default: last 6 calendar months including current month.
  const [y, m] = todayKey.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 6, 1)).toISOString().slice(0, 10);
  return { preset: "6m", fromKey: start, toKey: todayKey, asOfDay, isCustom: false };
}

async function PredictsBody({
  fromKey,
  toKey,
  asOfDay,
  todayKey,
  flow,
}: {
  fromKey: string;
  toKey: string;
  asOfDay: string;
  todayKey: string;
  flow: string;
}) {
  const [dataset, settings] = await Promise.all([
    loadPredictsDataset({ fromKey, toKey, asOfDay, todayKey, flow }),
    Promise.resolve(getPredictsSettings()),
  ]);
  return <PredictsDashboard dataset={dataset} initialSettings={settings} />;
}

export default async function PredictsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    flow?: string;
    range?: string;
    from?: string;
    to?: string;
    asOf?: string;
  }>;
}) {
  const sp = await searchParams;
  if (!(await hasFunnelAccess())) {
    return (
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <form action={unlockPredicts} className="card w-full max-w-sm space-y-4 p-6">
          <h1 className="text-xl font-extrabold">Предикты</h1>
          <p className="text-sm text-muted">Введите пароль аналитики, чтобы войти</p>
          {sp.error && <p className="text-sm font-semibold text-red-700">Пароль неверный.</p>}
          <input
            name="secret"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
            aria-label="Пароль аналитики"
          />
          <button className="btn btn-primary btn-block">Открыть</button>
        </form>
      </main>
    );
  }

  const todayKey = dayKey(utcToday());
  const activeFlow = sp.flow === "test" || sp.flow === "quiz" ? sp.flow : "all";
  const resolved = resolvePredictsRange({
    range: sp.range,
    from: sp.from,
    to: sp.to,
    asOf: sp.asOf,
    todayKey,
  });

  const navPill = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-bold transition ${
      active ? "bg-brand text-white font-extrabold shadow-sm" : "bg-surface-2 text-muted hover:text-ink"
    }`;

  const flowPill = (active: boolean, tone: "ink" | "purple" | "brand") => {
    if (active) {
      if (tone === "purple") return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-purple-600 text-white shadow-sm";
      if (tone === "brand") return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-brand text-white shadow-sm";
      return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-ink text-surface shadow-sm";
    }
    if (tone === "purple") return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-purple-500/10 text-purple-600 hover:bg-purple-500/20";
    if (tone === "brand") return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-brand/10 text-brand hover:bg-brand/20";
    return "rounded-lg px-3 py-1.5 text-xs font-bold transition bg-surface-2 text-muted hover:text-ink hover:bg-surface-3";
  };

  const flowLink = (nextFlow: string) =>
    buildPredictsUrl({
      flow: nextFlow,
      range: resolved.isCustom ? undefined : (resolved.preset ?? undefined),
      from: resolved.isCustom ? resolved.fromKey : undefined,
      to: resolved.isCustom ? resolved.toKey : undefined,
      asOf: resolved.asOfDay !== todayKey ? resolved.asOfDay : undefined,
    });

  const rangeLink = (nextRange: string) =>
    buildPredictsUrl({
      flow: activeFlow,
      range: nextRange,
      asOf: resolved.asOfDay !== todayKey ? resolved.asOfDay : undefined,
    });

  return (
    <main className="mx-auto max-w-[1460px] px-3 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6 overflow-x-clip">
      <div className="card p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">Аналитика</span>
              <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-bold text-muted" title="Даты когорт и платежей считаются в UTC+3">
                UTC+3
              </span>
              <div className="flex items-center rounded-xl bg-surface-2 p-1 gap-1">
                <a href="/funnel" className={navPill(false)}>Воронка</a>
                <a href="/funnel?section=revenue" className={navPill(false)}>Выручка</a>
                <a href="/funnel?section=members" className={navPill(false)}>Юзеры</a>
                <a href="/funnel/predicts" className={navPill(true)}>Предикты</a>
              </div>
            </div>
            <h1 className="mt-2 text-2xl font-black text-ink md:text-3xl">
              Предикты: экономика и план vs факт
            </h1>
            <p className="mt-1 text-xs text-muted max-w-2xl">
              Спенд Meta с комиссией карты, триалы, апсейлы, 1-е подписки и когортные продления M2–M6 с прогнозом окупаемости.
            </p>
          </div>
          <ThemeToggle />
        </div>

        {/* Traffic Source & Period Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted mr-1">Трафик:</span>
            <a href={flowLink("all")} className={flowPill(activeFlow === "all", "ink")}>Весь трафик</a>
            <a href={flowLink("test")} className={flowPill(activeFlow === "test", "purple")}>/test</a>
            <a href={flowLink("quiz")} className={flowPill(activeFlow === "quiz", "brand")}>/quiz</a>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1 text-xs">
            {(
              [
                ["3m", "3 мес"],
                ["6m", "6 мес"],
                ["ytd", "Этот год"],
                ["all", "Всё время"],
              ] as const
            ).map(([id, label]) => {
              const active = !resolved.isCustom && resolved.preset === id;
              return (
                <a
                  key={id}
                  href={rangeLink(id)}
                  className={`rounded-xl px-3 py-1.5 font-bold transition ${
                    active ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink hover:bg-surface-3/60"
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </div>
        </div>

        {/* Custom Range + As-Of Snapshot Form */}
        <form
          method="get"
          action="/funnel/predicts"
          className="flex flex-wrap items-end gap-3 border-t border-line pt-4 text-xs"
        >
          {activeFlow !== "all" && <input type="hidden" name="flow" value={activeFlow} />}
          <label className="flex flex-col gap-1 font-semibold text-muted">
            Когорты с
            <input
              type="date"
              name="from"
              defaultValue={resolved.fromKey}
              max={todayKey}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 font-semibold text-muted">
            по
            <input
              type="date"
              name="to"
              defaultValue={resolved.toKey}
              max={todayKey}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 font-semibold text-muted" title="Зафиксировать оплаты и зрелость на выбранную дату (например, 1 мая)">
            По состоянию на
            <input
              type="date"
              name="asOf"
              defaultValue={resolved.asOfDay}
              max={todayKey}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink"
            />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
          >
            Применить
          </button>
          {resolved.asOfDay !== todayKey && (
            <a
              href={buildPredictsUrl({
                flow: activeFlow,
                range: resolved.isCustom ? undefined : (resolved.preset ?? undefined),
                from: resolved.isCustom ? resolved.fromKey : undefined,
                to: resolved.isCustom ? resolved.toKey : undefined,
              })}
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted hover:text-ink"
            >
              Сбросить дату среза
            </a>
          )}
        </form>
      </div>

      <Suspense
        fallback={
          <div className="card p-6 text-sm text-muted" role="status">
            Загрузка когорт и спенда Meta…
          </div>
        }
      >
        <PredictsBody
          fromKey={resolved.fromKey}
          toKey={resolved.toKey}
          asOfDay={resolved.asOfDay}
          todayKey={todayKey}
          flow={activeFlow}
        />
      </Suspense>
    </main>
  );
}
