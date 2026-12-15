import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { BadgeTile } from "@/components/BadgeTile";
import { BADGES, getBadge, nextUp, type Metrics } from "@/lib/achievements";
import type { EarnedBadge } from "@/lib/achievements-db";

/** Dashboard strip: how many badges, the latest three, and the closest one to unlock. */
export async function AchievementsTeaser({ earned, metrics }: { earned: EarnedBadge[]; metrics: Metrics }) {
  const t = await getTranslations("achievements");
  const format = await getFormatter();
  const ids = new Set(earned.map((e) => e.badgeId));
  const latest = [...earned].sort((a, b) => b.unlockedAt.getTime() - a.unlockedAt.getTime()).slice(0, 3);
  const next = nextUp(metrics, ids);

  return (
    <section className="space-y-4" aria-labelledby="achievements-teaser">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="achievements-teaser" className="text-xl font-extrabold">{t("title")}</h2>
          <p className="mt-1 text-sm text-muted">{t("earnedCount", { earned: ids.size, total: BADGES.length })}</p>
        </div>
        <Link href="/achievements" className="text-sm font-bold text-brand hover:underline">{t("viewAll")} →</Link>
      </div>
      {latest.length === 0 && !next ? (
        <p className="card p-5 text-sm text-muted">{t("noneYet")}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {next && (
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("nextUp")}</p>
              <BadgeTile
                badge={next.badge}
                name={t(`badges.${next.badge.id}.name`)}
                description={t(`badges.${next.badge.id}.description`)}
                xpLabel={t("xpReward", { xp: next.badge.xp })}
                progress={{ current: next.current, target: next.badge.target, label: t("progress", { current: next.current, target: next.badge.target }) }}
              />
            </div>
          )}
          {latest.map((e, i) => {
            const badge = getBadge(e.badgeId)!;
            return (
              <div key={e.badgeId} className="space-y-2">
                <p className="text-xs font-bold tracking-wider text-muted uppercase">{i === 0 ? t("latest") : "\u00a0"}</p>
                <BadgeTile
                  badge={badge}
                  name={t(`badges.${badge.id}.name`)}
                  description={t(`badges.${badge.id}.description`)}
                  xpLabel={t("xpReward", { xp: badge.xp })}
                  earnedLabel={t("earnedOn", { date: format.dateTime(e.unlockedAt, { dateStyle: "medium" }) })}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
