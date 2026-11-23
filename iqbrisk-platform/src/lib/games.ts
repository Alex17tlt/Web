// Shared by server and browser code: keep this file free of server-only imports.
export const GAMES = [
  { slug: "schulte", msg: "schulte", levels: [4, 5, 6], defaultLevel: 5, better: "lower" },
  { slug: "n-back", msg: "nback", levels: [1, 2, 3], defaultLevel: 2, better: "higher" },
] as const;

export type GameSlug = (typeof GAMES)[number]["slug"];
export const GAME_SLUGS = GAMES.map((g) => g.slug) as [GameSlug, ...GameSlug[]];

export function getGame(slug: string) {
  return GAMES.find((g) => g.slug === slug);
}

/** Schulte: milliseconds → "23.4 s"; N-back: accuracy % → "92%" (locale-aware). */
export function formatScore(slug: string, score: number, locale: string) {
  if (slug === "schulte") {
    const seconds = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(score / 1000);
    return `${seconds} s`;
  }
  return new Intl.NumberFormat(locale, { style: "percent" }).format(score / 100);
}
