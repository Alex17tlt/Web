import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { NBackGame } from "@/components/games/NBackGame";
import { SchulteGame } from "@/components/games/SchulteGame";
import { requireMember } from "@/lib/auth/session";
import { bestResult, recentResults } from "@/lib/game-results";
import { formatScore, getGame } from "@/lib/games";

type Props = { params: Promise<{ slug: string }> };

export default async function GamePage({ params }: Props) {
  const { user } = await requireMember();
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();

  const t = await getTranslations("games");
  const format = await getFormatter();
  const locale = await getLocale();

  const bests: Record<number, number | null> = {};
  for (const level of game.levels) bests[level] = bestResult(user.id, game.slug, level)?.score ?? null;
  const recent = recentResults(user.id, game.slug);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/games" className="text-sm font-semibold text-muted hover:text-ink">
          ← {t("back")}
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{t(`${game.msg}.name`)}</h1>
        <p className="mt-2 text-muted">{t(`${game.msg}.description`)}</p>
      </div>

      {game.slug === "schulte" ? <SchulteGame bests={bests} /> : <NBackGame bests={bests} />}

      <section className="card p-6 md:p-8">
        <h2 className="text-lg font-bold">{t("recent")}</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noRecent")}</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-muted">{format.dateTime(r.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
                <span className="text-muted">{t(`${game.msg}.levelLabel`, { size: r.level, n: r.level })}</span>
                <span className="font-bold tabular-nums">{formatScore(game.slug, r.score, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
