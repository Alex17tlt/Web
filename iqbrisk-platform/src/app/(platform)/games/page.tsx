import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requireMember } from "@/lib/auth/session";
import { bestResult } from "@/lib/game-results";
import { formatScore, GAMES } from "@/lib/games";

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
};

export default async function GamesPage() {
  const { user } = await requireMember();
  const t = await getTranslations("games");
  const tn = await getTranslations("nav");
  const locale = await getLocale();

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{tn("games")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {GAMES.map((g) => {
          const best = bestResult(user.id, g.slug, g.defaultLevel);
          return (
            <Link
              key={g.slug}
              href={`/games/${g.slug}`}
              className="card group flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-lift md:p-8"
            >
              <span className="icon-tile">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {ICONS[g.slug]}
                </svg>
              </span>
              <h2 className="mt-4 text-xl font-extrabold">{t(`${g.msg}.name`)}</h2>
              <p className="mt-2 flex-1 text-muted">{t(`${g.msg}.description`)}</p>
              <p className="mt-4 text-sm font-semibold">
                {best ? t("best", { score: formatScore(g.slug, best.score, locale) }) : t("noBest")}
              </p>
              <span className="btn btn-primary btn-sm mt-5 self-start">{t("play")}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
