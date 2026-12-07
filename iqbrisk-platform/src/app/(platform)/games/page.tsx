import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requireMember } from "@/lib/auth/session";
import {
  bestResult,
  getDailyWorkoutProgress,
  getUserBrainStats,
  getUserDailyStreak,
} from "@/lib/game-results";
import { evaluateTier, formatScore, GAMES, getGame } from "@/lib/games";

const ICONS: Record<string, React.ReactNode> = {
  schulte: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
    </>
  ),
  "n-back": (
    <>
      <rect x="3" y="7" width="10" height="13" rx="2" />
      <path d="M8 4h9a2 2 0 0 1 2 2v11" />
      <path d="M6.5 15l1.5-5 1.5 5M7 13.5h2" />
    </>
  ),
  "memory-matrix": (
    <>
      <rect x="3" y="3" width="5" height="5" rx="1.5" />
      <rect x="10" y="3" width="5" height="5" rx="1.5" fill="currentColor" fillOpacity="0.4" />
      <rect x="16" y="3" width="5" height="5" rx="1.5" />
      <rect x="3" y="10" width="5" height="5" rx="1.5" fill="currentColor" fillOpacity="0.4" />
      <rect x="10" y="10" width="5" height="5" rx="1.5" />
      <rect x="16" y="10" width="5" height="5" rx="1.5" fill="currentColor" fillOpacity="0.4" />
      <rect x="3" y="16" width="5" height="5" rx="1.5" />
      <rect x="10" y="16" width="5" height="5" rx="1.5" />
      <rect x="16" y="16" width="5" height="5" rx="1.5" fill="currentColor" fillOpacity="0.4" />
    </>
  ),
  "stroop-switch": (
    <>
      <path d="M16 3h5v5" />
      <path d="M4 20L21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </>
  ),
  "symbol-match": (
    <>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </>
  ),
};

const DOMAIN_STYLES: Record<string, string> = {
  attention: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  memory: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  flexibility: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  speed: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  reasoning: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
};

const TIER_ICONS: Record<string, string> = {
  diamond: "💎",
  gold: "🥇",
  silver: "🥈",
  bronze: "🥉",
};

export default async function GamesPage() {
  const { user } = await requireMember();
  const t = await getTranslations("games");
  const tn = await getTranslations("nav");
  const td = await getTranslations("domains");
  const locale = await getLocale();

  const streak = getUserDailyStreak(user.id);
  const workout = getDailyWorkoutProgress(user.id);
  const brainStats = getUserBrainStats(user.id);
  const recommendedGame = getGame(workout.recommendedSlug);

  return (
    <div className="space-y-8">
      {/* Page Title & Intro */}
      <div>
        <span className="eyebrow">{tn("games")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      {/* Gamification Hub Banner: Streak + Daily Workout + XP */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* 1. Daily Streak Card */}
        <div className="card card-glow flex flex-col justify-between p-6">
          <div className="flex items-center justify-between">
            <span className="text-3xl">🔥</span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-wide">
              {streak.currentStreak > 0 ? `${streak.currentStreak} Days` : "Ready"}
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-black">{t("streak.count", { count: streak.currentStreak })}</h3>
            <p className="mt-1 text-xs font-semibold text-muted">
              {streak.playedToday
                ? t("streak.activeToday")
                : streak.streakAtRisk
                  ? t("streak.atRisk", { count: streak.currentStreak })
                  : t("streak.start")}
            </p>
          </div>
        </div>

        {/* 2. Daily Brain Workout Card */}
        <div className="card card-glow flex flex-col justify-between p-6">
          <div className="flex items-center justify-between">
            <span className="text-3xl">{workout.isComplete ? "🎉" : "🎯"}</span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: workout.target }, (_, i) => {
                const filled = i < workout.completed;
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full transition-all ${
                      filled ? "bg-accent shadow-[0_0_8px_rgba(19,184,166,0.6)]" : "bg-line"
                    }`}
                  />
                );
              })}
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-black">{t("dailyWorkout.title")}</h3>
            <p className="mt-1 text-xs font-semibold text-muted">
              {workout.isComplete
                ? t("dailyWorkout.done")
                : t("dailyWorkout.progress", { completed: workout.completed, target: workout.target })}
            </p>
            {!workout.isComplete && recommendedGame && (
              <Link
                href={`/games/${recommendedGame.slug}`}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
              >
                {t("dailyWorkout.recommend", { game: t(`${recommendedGame.msg}.name`) })} →
              </Link>
            )}
          </div>
        </div>

        {/* 3. Brain Score & XP Card */}
        <div className="card card-glow flex flex-col justify-between p-6">
          <div className="flex items-center justify-between">
            <span className="text-3xl">⚡</span>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-black text-brand uppercase tracking-wide">
              Level {brainStats.level}
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-black">{brainStats.totalXp} XP</h3>
            <p className="mt-1 text-xs font-semibold text-muted">
              {brainStats.levelTitle} · {brainStats.progressPercent}% to Level {brainStats.level + 1}
            </p>
            <div className="track mt-3 h-2">
              <div
                className="fill h-full rounded-full"
                style={{ width: `${brainStats.progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5-Game Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((g) => {
          const best = bestResult(user.id, g.slug, g.defaultLevel);
          const tier = best ? evaluateTier(g.slug, g.defaultLevel, best.score) : null;
          const domainClass = DOMAIN_STYLES[g.domain] ?? DOMAIN_STYLES.attention;

          return (
            <Link
              key={g.slug}
              href={`/games/${g.slug}`}
              className="card group flex flex-col justify-between p-6 transition hover:-translate-y-0.5 hover:shadow-lift md:p-8"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="icon-tile">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {ICONS[g.slug]}
                    </svg>
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-black uppercase tracking-wider ${domainClass}`}>
                    {td(g.domain)}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-extrabold">{t(`${g.msg}.name`)}</h2>
                <p className="mt-2 text-sm text-muted">{t(`${g.msg}.description`)}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-line/60">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <p className="text-xs font-bold text-muted uppercase">Best</p>
                    <p className="font-extrabold text-ink">
                      {best ? formatScore(g.slug, best.score, locale) : t("noBest")}
                    </p>
                  </div>
                  {tier && (
                    <span className="rounded-full bg-surface-2 border border-line px-2.5 py-1 text-xs font-bold">
                      {TIER_ICONS[tier.tier]} {t(`tier.${tier.tier}`)}
                    </span>
                  )}
                </div>

                <span className="btn btn-primary btn-sm mt-4 w-full justify-center">{t("play")}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
