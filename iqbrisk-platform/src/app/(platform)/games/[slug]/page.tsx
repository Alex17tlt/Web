import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { MemoryMatrixGame } from "@/components/games/MemoryMatrixGame";
import { NBackGame } from "@/components/games/NBackGame";
import { RuleRushGame } from "@/components/games/RuleRushGame";
import { SchulteGame } from "@/components/games/SchulteGame";
import { StroopSwitchGame } from "@/components/games/StroopSwitchGame";
import { SymbolMatchGame } from "@/components/games/SymbolMatchGame";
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
  const td = await getTranslations("domains");
  const format = await getFormatter();
  const locale = await getLocale();

  const bests: Record<number, number | null> = {};
  for (const level of game.levels) bests[level] = bestResult(user.id, game.slug, level)?.score ?? null;
  const recent = recentResults(user.id, game.slug);

  function renderGame() {
    switch (game!.slug) {
      case "schulte":
        return <SchulteGame bests={bests} />;
      case "n-back":
        return <NBackGame bests={bests} />;
      case "memory-matrix":
        return <MemoryMatrixGame bests={bests} />;
      case "stroop-switch":
        return <StroopSwitchGame bests={bests} />;
      case "symbol-match":
        return <SymbolMatchGame bests={bests} />;
      case "rule-rush":
        return <RuleRushGame bests={bests} />;
      default:
        return notFound();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/games" className="text-sm font-semibold text-muted hover:text-ink">
          ← {t("back")}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold md:text-4xl">{t(`${game.msg}.name`)}</h1>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand uppercase tracking-wider">
            {td(game.domain)}
          </span>
        </div>
        <p className="mt-2 text-muted">{t(`${game.msg}.description`)}</p>
      </div>

      {renderGame()}

      <section className="card p-6 md:p-8">
        <h2 className="text-lg font-bold">{t("recent")}</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noRecent")}</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-muted">{format.dateTime(r.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
                <span className="text-muted">
                  {t(`${game.msg}.levelLabel`, { size: r.level, n: r.level, count: r.level, level: r.level })}
                </span>
                <span className="font-bold tabular-nums">{formatScore(game.slug, r.score, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
