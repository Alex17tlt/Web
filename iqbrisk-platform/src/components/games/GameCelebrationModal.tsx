"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import type { SaveGameResponse } from "@/app/(platform)/games/actions";
import { getBadge } from "@/lib/achievements";
import { formatScore, getGame } from "@/lib/games";

interface Props {
  slug: string;
  score: number;
  locale: string;
  response: SaveGameResponse | null;
  onPlayAgain: () => void;
}

const TIER_ICONS: Record<string, string> = {
  diamond: "💎",
  gold: "🥇",
  silver: "🥈",
  bronze: "🥉",
};

export function GameCelebrationModal({ slug, score, locale, response, onPlayAgain }: Props) {
  const t = useTranslations("games");
  const td = useTranslations("daily");
  const ts = useTranslations("skills");
  const fmt = useFormatter();
  const tdom = useTranslations("domains");
  const ta = useTranslations("achievements");
  const isBest = response?.isBest ?? false;
  const tier = response?.tier;
  const streak = response?.streak;
  const dailyWorkout = response?.dailyWorkout;
  const xpEarned = response?.xpEarned ?? 20;

  const nextSlug = dailyWorkout?.recommendedSlug && dailyWorkout.recommendedSlug !== slug ? dailyWorkout.recommendedSlug : null;
  const nextGame = nextSlug ? getGame(nextSlug) : null;

  return (
    <div className="mt-8 rounded-3xl border border-line bg-surface p-6 shadow-lift text-center iq-pop md:p-8">
      {isBest && (
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-1.5 text-sm font-extrabold text-brand iq-pulse">
          ✨ {t("celebration.newBest")} ✨
        </div>
      )}

      <h3 className="text-2xl font-extrabold">{t("celebration.title")}</h3>
      <p className="mt-2 text-4xl font-black text-brand tracking-tight md:text-5xl">
        {formatScore(slug, score, locale)}
      </p>

      {tier && (
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3.5 py-1 text-sm font-bold">
          {tier.tier === "bronze" ? (
            <>
              <span>🌱</span>
              <span>{td("warmingUp")}</span>
            </>
          ) : (
            <>
              <span>{TIER_ICONS[tier.tier] ?? "⭐"}</span>
              <span>{t(`tier.${tier.tier}`)}</span>
              <span className="text-muted">·</span>
              <span className="text-muted">{t("tier.topPercent", { percent: tier.percentile })}</span>
            </>
          )}
        </div>
      )}

      {response?.skill && (
        <p className="mt-3 text-sm font-bold text-accent">
          {response.skill.after > response.skill.before
            ? ts("celebrate", { domain: tdom(response.skill.domain), from: response.skill.before, to: response.skill.after })
            : response.skill.applied >= 0.05
              ? ts("gainLine", { domain: tdom(response.skill.domain), points: fmt.number(response.skill.applied, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })
              : ts("growing", { domain: tdom(response.skill.domain) })}
        </p>
      )}

      {/* Rewards Grid */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* XP Card */}
        <div className="rounded-2xl border border-line/60 bg-surface-2 p-4 text-center">
          <span className="text-2xl">⚡</span>
          <p className="mt-1 text-lg font-black text-ink">{t("celebration.xpEarned", { xp: xpEarned })}</p>
          <p className="text-xs font-semibold text-muted">{td("xpBoost")}</p>
        </div>

        {/* Streak Card */}
        <div className="rounded-2xl border border-line/60 bg-surface-2 p-4 text-center">
          <span className="text-2xl">🔥</span>
          <p className="mt-1 text-lg font-black text-ink">
            {t("streak.count", { count: streak?.currentStreak ?? 1 })}
          </p>
          <p className="text-xs font-semibold text-accent">{t("celebration.streakBonus")}</p>
        </div>

        {/* Daily Workout Card */}
        <div className="rounded-2xl border border-line/60 bg-surface-2 p-4 text-center">
          <span className="text-2xl">{dailyWorkout?.isComplete ? "🎉" : "🎯"}</span>
          <p className="mt-1 text-lg font-black text-ink">
            {dailyWorkout?.completed ?? 1} / {dailyWorkout?.target ?? 3}
          </p>
          <p className="text-xs font-semibold text-muted">
            {dailyWorkout?.isComplete ? t("dailyWorkout.completedTitle") : t("dailyWorkout.title")}
          </p>
        </div>
      </div>

      {response && response.newBadges.length > 0 && (
        <div className="mt-6 rounded-2xl border border-brand/30 bg-brand-soft p-4">
          <p className="text-sm font-extrabold text-brand">{ta("newBadges", { count: response.newBadges.length })}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-4">
            {response.newBadges.flatMap((id) => getBadge(id) ?? []).map((badge) => (
              <li key={badge.id} className="flex items-center gap-2 text-left">
                <span aria-hidden="true" className="text-3xl">{badge.icon}</span>
                <span>
                  <span className="block text-sm font-bold leading-tight">{ta(`badges.${badge.id}.name`)}</span>
                  <span className="block text-xs font-semibold text-accent">{ta("xpReward", { xp: badge.xp })}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {nextSlug && nextGame ? (
          <Link href={`/games/${nextSlug}`} className="btn btn-primary w-full sm:w-auto">
            {t("celebration.nextGame")} ({t(`${nextGame.msg}.name`)})
          </Link>
        ) : null}
        <button type="button" onClick={onPlayAgain} className="btn btn-secondary w-full sm:w-auto">
          {t("celebration.playAgain")}
        </button>
        <Link href="/games" className="btn btn-ghost w-full sm:w-auto">
          {t("celebration.allGames")}
        </Link>
      </div>
    </div>
  );
}
