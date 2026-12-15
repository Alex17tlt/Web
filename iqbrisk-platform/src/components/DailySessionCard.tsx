import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { DailySession } from "@/lib/daily-session";
import type { DailyStreakInfo } from "@/lib/game-results";

const ICON = { game: "🎮", lesson: "📘", test: "📝" } as const;

/** Today's three steps plus the streak. Wording stays encouraging, with no loss or failure messages. */
export async function DailySessionCard({ session, streak }: { session: DailySession; streak: DailyStreakInfo }) {
  const t = await getTranslations("daily");
  const tg = await getTranslations("games");
  const tc = await getTranslations("courses");
  const tt = await getTranslations("tests");

  const name = (task: DailySession["tasks"][number]) =>
    task.kind === "game" ? tg(`${task.msg}.name`) : task.kind === "lesson" ? tc(`${task.msg}.name`) : tt(`${task.msg}.name`);
  const label = (task: DailySession["tasks"][number]) =>
    task.kind === "game"
      ? t("task.game", { name: name(task) })
      : task.kind === "lesson"
        ? t("task.lesson", { name: name(task), n: task.lesson })
        : t("task.test", { name: name(task), minutes: task.minutes });

  const streakNote = streak.playedToday
    ? t("streak.active")
    : streak.freezeUsed && streak.currentStreak > 0
      ? t("streak.freeze")
      : streak.currentStreak > 0
        ? t("streak.keep")
        : t("streak.none");

  return (
    <section className="card card-glow p-5 sm:p-6" aria-labelledby="daily-session-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="daily-session-title" className="text-xl font-extrabold">{t("title")}</h2>
          <p className="mt-1 text-sm text-muted">{session.complete ? t("complete") : t("subtitle")}</p>
        </div>
        <div className="text-right">
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-600 dark:text-amber-400">
            🔥 {streak.currentStreak > 0 ? t("streak.badge", { count: streak.currentStreak }) : t("streak.ready")}
          </span>
          <p className="mt-2 max-w-[16rem] text-xs font-semibold text-muted">{streakNote}</p>
        </div>
      </div>

      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {session.tasks.map((task) => (
          <li key={task.kind} className="flex flex-col rounded-2xl border border-line/60 bg-surface-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl" aria-hidden="true">{task.done ? "✅" : ICON[task.kind]}</span>
              {task.done && <span className="text-xs font-bold text-accent">{t("doneLabel")}</span>}
            </div>
            <p className="mt-2 flex-1 text-sm font-bold">{label(task)}</p>
            {!task.done &&
              (task.kind === "game" ? (
                <Link href={task.href} className="btn btn-primary btn-sm mt-3 w-full justify-center">{t("start")}</Link>
              ) : (
                <a href={task.href} className="btn btn-primary btn-sm mt-3 w-full justify-center">{t("start")}</a>
              ))}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs font-semibold text-muted">{t("progress", { done: session.doneCount, total: session.tasks.length })}</p>
    </section>
  );
}
