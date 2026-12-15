import { getFormatter, getTranslations } from "next-intl/server";
import { BadgeTile } from "@/components/BadgeTile";
import { BadgeToast } from "@/components/BadgeToast";
import { BADGE_CATEGORIES, BADGES } from "@/lib/achievements";
import { awardAchievements, buildMetrics, getEarned, getUnseenBadges } from "@/lib/achievements-db";
import { requireMember } from "@/lib/auth/session";
import { getUserBrainStats } from "@/lib/game-results";

export default async function AchievementsPage() {
  const { user } = await requireMember();
  awardAchievements(user.id); // also unlocks anything earned before badges existed
  const earned = new Map(getEarned(user.id).map((e) => [e.badgeId, e]));
  const metrics = buildMetrics(user.id);
  const unseen = getUnseenBadges(user.id);
  const stats = getUserBrainStats(user.id);
  const t = await getTranslations("achievements");
  const td = await getTranslations("daily");
  const format = await getFormatter();

  return (
    <div className="space-y-10">
      <BadgeToast badges={unseen.map((b) => ({ id: b.id, icon: b.icon, xp: b.xp, name: t(`badges.${b.id}.name`) }))} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-muted">{t("subtitle")}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black tabular-nums">{t("earnedCount", { earned: earned.size, total: BADGES.length })}</p>
          <p className="text-sm font-semibold text-muted">
            {format.number(stats.totalXp)} XP · {td("level", { level: stats.level })}
          </p>
        </div>
      </header>

      {BADGE_CATEGORIES.map((category) => (
        <section key={category} className="space-y-4 border-t border-line pt-6">
          <h2 className="text-xl font-extrabold">{t(`categories.${category}`)}</h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {BADGES.filter((b) => b.category === category).map((badge) => {
              const e = earned.get(badge.id);
              const current = Math.min(badge.target, badge.progress(metrics));
              return (
                <BadgeTile
                  key={badge.id}
                  badge={badge}
                  name={t(`badges.${badge.id}.name`)}
                  description={t(`badges.${badge.id}.description`)}
                  xpLabel={t("xpReward", { xp: badge.xp })}
                  earnedLabel={e ? t("earnedOn", { date: format.dateTime(e.unlockedAt, { dateStyle: "medium" }) }) : undefined}
                  progress={e ? undefined : { current, target: badge.target, label: t("progress", { current, target: badge.target }) }}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
