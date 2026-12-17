import "server-only";
import { Suspense } from "react";
import type { MembersDynamics, MembersReport } from "@/lib/members-report";
import { DynamicsCards, type DynamicsCard } from "./dynamics/DynamicsCards";
import type { DynamicsView } from "./dynamics/metrics";
import { PastDueBreakdown } from "./PastDueBreakdown";

const STATUS_LABELS: Record<string, string> = {
  trialing: "на платном пробном периоде",
  active: "продлили",
  canceling: "отменяют",
  past_due: "проблема с оплатой",
};

const LEVEL_TITLES: Record<string, string> = {
  Novice: "Новичок",
  Explorer: "Исследователь",
  Strategist: "Стратег",
  "Focus Master": "Мастер фокуса",
  "Agility Expert": "Эксперт ловкости",
  Mastermind: "Гений",
};

function pct(part: number, whole: number) {
  return whole === 0 ? "—" : `${Math.round((part / whole) * 1000) / 10}%`;
}

function minutes(value: number | null) {
  if (value === null) return "—";
  if (value < 1) return `${Math.round(value * 60)} сек`;
  return `${(Math.round(value * 10) / 10).toLocaleString("en")} мин`;
}

function Bar({ label, count, total, tone = "brand", note }: { label: string; count: number; total: number; tone?: "brand" | "rose" | "amber"; note?: string }) {
  const width = total === 0 ? 0 : Math.min(100, (count / total) * 100);
  const fill = tone === "rose" ? "bg-rose-500" : tone === "amber" ? "bg-amber-500" : "bg-gradient-to-r from-brand to-brand-2";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">
          {label}
          {note && <small className="ml-2 font-normal text-muted">{note}</small>}
        </span>
        <span className="tabular-nums font-medium text-muted">
          <strong className="text-ink">{count.toLocaleString()}</strong> ({pct(count, total)})
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full ${fill}`} style={{ width: `${Math.max(count > 0 ? 2 : 0, width)}%` }} />
      </div>
    </div>
  );
}

const RATE_NOTE = "Доля за день — это доля участников этого дня, которые сделали это в тот же день.";
const MINUTES_NOTE = "Каждый день усредняет участников, у которых в этот день есть учтённое время.";

function paymentIssues(count: number) {
  return (
    <span className="group/pay relative">
      <button
        type="button"
        className="inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full bg-rose-500/15 text-xs font-black leading-none text-rose-600 dark:text-rose-400"
        aria-label={`Проблем с оплатой: ${count.toLocaleString()}`}
      >
        !
      </button>
      <div className="invisible pointer-events-none absolute right-0 top-full z-30 mt-2 w-80 max-w-[90vw] rounded-2xl border border-line bg-surface p-4 text-left text-xs font-normal normal-case tracking-normal opacity-0 shadow-lg transition group-hover/pay:pointer-events-auto group-hover/pay:visible group-hover/pay:opacity-100 group-focus-within/pay:pointer-events-auto group-focus-within/pay:visible group-focus-within/pay:opacity-100">
        <Suspense fallback={<p className="text-muted">Спрашиваем Stripe, почему продления не прошли…</p>}>
          <PastDueBreakdown />
        </Suspense>
      </div>
    </span>
  );
}

export function MembersSection({ report, dynamics, preview, rangeLabel }: { report: MembersReport; dynamics: MembersDynamics; preview: DynamicsView; rangeLabel: string }) {
  const { activeMembers: total, engagement, time, dead, levels } = report;
  const statusSub = Object.entries(report.byStatus)
    .map(([status, n]) => `${n.toLocaleString()} ${STATUS_LABELS[status] ?? status}`)
    .join(" · ");
  const deadTotal = dead.neverStarted + dead.lapsed;
  const valueClass = "text-2xl text-ink";
  const headlines: DynamicsCard[] = [
    {
      id: "activeMembers",
      kind: "count",
      label: "Активные участники",
      value: total.toLocaleString(),
      sub: statusSub || "Сейчас ни у кого нет доступа.",
      subClass: "mt-1 text-xs text-muted",
      valueClass,
      corner: report.byStatus.past_due > 0 ? paymentIssues(report.byStatus.past_due) : undefined,
    },
    {
      id: "gameRate",
      kind: "percent",
      label: "Играют",
      value: pct(engagement.games, total),
      sub: `${engagement.games.toLocaleString()} из ${total.toLocaleString()} активных`,
      valueClass,
      detailNote: RATE_NOTE,
    },
    {
      id: "testRate",
      kind: "percent",
      label: "Проходят тесты",
      value: pct(engagement.tests, total),
      sub: `${engagement.tests.toLocaleString()} из ${total.toLocaleString()} активных`,
      valueClass,
      detailNote: RATE_NOTE,
    },
    {
      id: "avgMinutes",
      kind: "minutes",
      label: "Среднее время за активный день",
      value: minutes(time.avgMinutesPerActiveDay),
      sub: time.trackedMembers ? `Учтено участников: ${time.trackedMembers.toLocaleString()}` : "В этом периоде время ещё не учтено.",
      valueClass,
      detailNote: MINUTES_NOTE,
    },
  ];
  const timeCards: DynamicsCard[] = [
    {
      id: "perActiveDay",
      seriesId: "avgMinutes",
      kind: "minutes",
      label: "За активный день",
      value: minutes(time.avgMinutesPerActiveDay),
      sub: "Среднее в дни, когда они были активны",
      valueClass,
      detailNote: MINUTES_NOTE,
    },
    {
      id: "minutesPerMember",
      plain: true,
      label: "На участника за период",
      value: minutes(time.avgMinutesPerMember),
      sub: "Средняя сумма на учтённого участника",
      valueClass,
    },
    {
      id: "medianMinutes",
      kind: "minutes",
      label: "Медианный участник",
      value: minutes(time.medianMinutesPerMember),
      sub: "Половина проводит больше, половина меньше",
      valueClass,
      detailNote: "Каждый день — медиана участников с учтённым временем в этот день.",
    },
  ];

  return (
    <div className="space-y-6">
      <DynamicsCards cards={headlines} view={dynamics} preview={preview} gridClass="grid grid-cols-2 gap-4 lg:grid-cols-4" />
      <p className="text-xs text-muted">
        Активность считается за {rangeLabel}. Фильтры потока и страны к метрикам участников не применяются. Доля за день считается от участников этого дня.
      </p>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Что делают активные участники</h2>
          <p className="mt-0.5 text-xs text-muted">Доля активных, у кого в периоде есть хотя бы одно завершение.</p>
        </div>
        <div className="space-y-3.5">
          <Bar label="Играли" count={engagement.games} total={total} />
          <Bar label="Закончили тест" count={engagement.tests} total={total} />
          <Bar label="Прошли урок" count={engagement.lessons} total={total} />
          <Bar label="Ничего не делали в этом периоде" count={engagement.none} total={total} tone="rose" />
        </div>
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Время на платформе</h2>
          <p className="mt-0.5 text-xs text-muted">
            Только активное время: вкладка видна, и участник кликает, нажимает, печатает или скроллит.
          </p>
        </div>
        <DynamicsCards cards={timeCards} view={dynamics} preview={preview} showNote={false} gridClass="grid grid-cols-1 gap-3 sm:grid-cols-3" />
        <p className="text-xs text-muted">
          {time.trackingSince
            ? `Учёт с ${time.trackingSince}: время есть у ${time.trackedMembers.toLocaleString()} из ${total.toLocaleString()} активных. Более ранние визиты не записывались.`
            : "Учёт ещё ничего не записал. Цифры появятся, когда участники начнут пользоваться платформой."}
        </p>
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Мёртвые участники</h2>
            <p className="mt-0.5 text-xs text-muted">
              Заходили в кабинет, но ничего не делают. Активностью считаются только игры, тесты и уроки.
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black tabular-nums text-rose-600">{deadTotal.toLocaleString()}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">
              мёртвых из {dead.pool.toLocaleString()} ({pct(deadTotal, dead.pool)})
            </div>
          </div>
        </div>
        <div className="space-y-3.5">
          <Bar label="Никогда не начинали" count={dead.neverStarted} total={dead.pool} tone="rose" note={`кабинет видели больше ${dead.graceDays} дней назад, ничего не сделали`} />
          <Bar label="Затихли" count={dead.lapsed} total={dead.pool} tone="amber" note={`что-то делали, но ничего уже ${dead.lapseDays}+ дней`} />
        </div>
        {dead.neverEntered > 0 && (
          <p className="text-xs text-muted">
            Ещё {dead.neverEntered.toLocaleString()} активных так и не открыли кабинет. Они не входят в цифру выше: мёртвый — это тот, кто зашёл хотя бы раз и остановился.
          </p>
        )}
        {dead.newlyJoined > 0 && (
          <p className="text-xs text-muted">
            Ещё {dead.newlyJoined.toLocaleString()} присоединились за последние {dead.graceDays} дней и ещё не начали. Они не считаются мёртвыми.
          </p>
        )}
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Уровни</h2>
          <p className="mt-0.5 text-xs text-muted">Активные участники по текущему уровню и сколько дошли до этого уровня или выше.</p>
        </div>
        <div className="space-y-3.5">
          {levels.map((row) => (
            <Bar key={row.level} label={`Уровень ${row.level} · ${LEVEL_TITLES[row.title] ?? row.title}`} count={row.count} total={total} note={`${row.reached.toLocaleString()} достигли L${row.level}+`} />
          ))}
        </div>
      </section>
    </div>
  );
}
