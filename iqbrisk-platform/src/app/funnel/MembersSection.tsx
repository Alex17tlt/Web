import "server-only";
import { Suspense } from "react";
import type { MembersDynamics, MembersReport } from "@/lib/members-report";
import { DynamicsCards, type DynamicsCard } from "./dynamics/DynamicsCards";
import { PastDueBreakdown } from "./PastDueBreakdown";

const STATUS_LABELS: Record<string, string> = {
  trialing: "on paid trial",
  active: "renewed",
  canceling: "canceling",
  past_due: "payment issue",
};

function pct(part: number, whole: number) {
  return whole === 0 ? "—" : `${Math.round((part / whole) * 1000) / 10}%`;
}

function minutes(value: number | null) {
  if (value === null) return "—";
  if (value < 1) return `${Math.round(value * 60)} sec`;
  return `${(Math.round(value * 10) / 10).toLocaleString("en")} min`;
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

const RATE_NOTE = "Each day's rate is the share of that day's members who did it that day.";
const MINUTES_NOTE = "Each day averages members with tracked time that day.";

function paymentIssues(count: number) {
  return (
    <span className="group/pay relative">
      <button
        type="button"
        className="inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full bg-rose-500/15 text-xs font-black leading-none text-rose-600 dark:text-rose-400"
        aria-label={`${count.toLocaleString()} payment issues`}
      >
        !
      </button>
      <div className="invisible pointer-events-none absolute right-0 top-full z-30 mt-2 w-80 max-w-[90vw] rounded-2xl border border-line bg-surface p-4 text-left text-xs font-normal normal-case tracking-normal opacity-0 shadow-lg transition group-hover/pay:pointer-events-auto group-hover/pay:visible group-hover/pay:opacity-100 group-focus-within/pay:pointer-events-auto group-focus-within/pay:visible group-focus-within/pay:opacity-100">
        <Suspense fallback={<p className="text-muted">Asking Stripe why the renewals failed…</p>}>
          <PastDueBreakdown />
        </Suspense>
      </div>
    </span>
  );
}

export function MembersSection({ report, dynamics, rangeLabel }: { report: MembersReport; dynamics: MembersDynamics; rangeLabel: string }) {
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
      label: "Active members",
      value: total.toLocaleString(),
      sub: statusSub || "No member has access right now.",
      subClass: "mt-1 text-xs text-muted",
      valueClass,
      corner: report.byStatus.past_due > 0 ? paymentIssues(report.byStatus.past_due) : undefined,
    },
    {
      id: "gameRate",
      kind: "percent",
      label: "Play games",
      value: pct(engagement.games, total),
      sub: `${engagement.games.toLocaleString()} of ${total.toLocaleString()} active members`,
      valueClass,
      detailNote: RATE_NOTE,
    },
    {
      id: "testRate",
      kind: "percent",
      label: "Take tests",
      value: pct(engagement.tests, total),
      sub: `${engagement.tests.toLocaleString()} of ${total.toLocaleString()} active members`,
      valueClass,
      detailNote: RATE_NOTE,
    },
    {
      id: "avgMinutes",
      kind: "minutes",
      label: "Avg time per active day",
      value: minutes(time.avgMinutesPerActiveDay),
      sub: time.trackedMembers ? `${time.trackedMembers.toLocaleString()} members tracked` : "No time tracked in this range yet.",
      valueClass,
      detailNote: MINUTES_NOTE,
    },
  ];
  const lesson: DynamicsCard = {
    id: "lessonRate",
    kind: "percent",
    label: "Completed a lesson",
    value: pct(engagement.lessons, total),
    sub: `${engagement.lessons.toLocaleString()} of ${total.toLocaleString()} active members`,
    valueClass,
    detailNote: RATE_NOTE,
  };
  const timeCards: DynamicsCard[] = [
    {
      id: "perActiveDay",
      seriesId: "avgMinutes",
      kind: "minutes",
      label: "Per active day",
      value: minutes(time.avgMinutesPerActiveDay),
      sub: "Average on days they were active",
      valueClass,
      detailNote: MINUTES_NOTE,
    },
    {
      id: "minutesPerMember",
      plain: true,
      label: "Per member, in range",
      value: minutes(time.avgMinutesPerMember),
      sub: "Average total per tracked member",
      valueClass,
    },
    {
      id: "medianMinutes",
      kind: "minutes",
      label: "Median member",
      value: minutes(time.medianMinutesPerMember),
      sub: "Half spend more, half less",
      valueClass,
      detailNote: "Each day is the median member with tracked time that day.",
    },
  ];

  return (
    <div className="space-y-6">
      <DynamicsCards cards={headlines} view={dynamics} gridClass="grid grid-cols-2 gap-4 lg:grid-cols-4" />
      <p className="text-xs text-muted">
        Activity is counted over {rangeLabel}. Flow and country filters do not apply to member metrics. Each day's rate uses that day's members.
      </p>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">What active members do</h2>
          <p className="mt-0.5 text-xs text-muted">Share of active members with at least one completion in the range.</p>
        </div>
        <DynamicsCards cards={[lesson]} view={dynamics} inset showNote={false} gridClass="grid grid-cols-2 gap-3 lg:grid-cols-4" />
        <div className="space-y-3.5">
          <Bar label="Played a game" count={engagement.games} total={total} />
          <Bar label="Finished a test" count={engagement.tests} total={total} />
          <Bar label="Completed a lesson" count={engagement.lessons} total={total} />
          <Bar label="Did nothing in this range" count={engagement.none} total={total} tone="rose" />
        </div>
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Time on platform</h2>
          <p className="mt-0.5 text-xs text-muted">
            Active time only: the tab is visible and the member is clicking, tapping, typing or scrolling.
          </p>
        </div>
        <DynamicsCards cards={timeCards} view={dynamics} showNote={false} gridClass="grid grid-cols-1 gap-3 sm:grid-cols-3" />
        <p className="text-xs text-muted">
          {time.trackingSince
            ? `Tracking since ${time.trackingSince}: ${time.trackedMembers.toLocaleString()} of ${total.toLocaleString()} active members have tracked time. Earlier visits were never recorded.`
            : "Tracking has not recorded anything yet. Numbers appear after members use the platform."}
        </p>
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Dead members</h2>
            <p className="mt-0.5 text-xs text-muted">
              Entered the dashboard but are doing nothing. Only games, tests and lessons count as activity.
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black tabular-nums text-rose-600">{deadTotal.toLocaleString()}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-2">
              dead of {dead.pool.toLocaleString()} ({pct(deadTotal, dead.pool)})
            </div>
          </div>
        </div>
        <div className="space-y-3.5">
          <Bar label="Never started" count={dead.neverStarted} total={dead.pool} tone="rose" note={`dashboard seen over ${dead.graceDays} days ago, nothing done ever`} />
          <Bar label="Lapsed" count={dead.lapsed} total={dead.pool} tone="amber" note={`did something once, nothing in ${dead.lapseDays}+ days`} />
        </div>
        {dead.neverEntered > 0 && (
          <p className="text-xs text-muted">
            {dead.neverEntered.toLocaleString()} more active {dead.neverEntered === 1 ? "member has" : "members have"} never opened the dashboard at all. They are not counted above, because dead means entered once and stopped.
          </p>
        )}
        {dead.newlyJoined > 0 && (
          <p className="text-xs text-muted">
            {dead.newlyJoined.toLocaleString()} more joined in the last {dead.graceDays} days and have not started yet. They are not counted as dead.
          </p>
        )}
      </section>

      <section className="card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-extrabold text-ink">Levels</h2>
          <p className="mt-0.5 text-xs text-muted">Active members by current level, and how many have reached each level or higher.</p>
        </div>
        <div className="space-y-3.5">
          {levels.map((row) => (
            <Bar key={row.level} label={`Level ${row.level} · ${row.title}`} count={row.count} total={total} note={`${row.reached.toLocaleString()} reached L${row.level}+`} />
          ))}
        </div>
      </section>
    </div>
  );
}
