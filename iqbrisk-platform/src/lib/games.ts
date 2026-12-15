import type { Domain } from "./types";

export type PerformanceTier = "bronze" | "silver" | "gold" | "diamond";

export interface GameConfig {
  readonly slug: string;
  readonly msg: string;
  readonly domain: Domain;
  readonly levels: readonly number[];
  readonly defaultLevel: number;
  readonly better: "lower" | "higher";
  readonly unit: "time" | "percent" | "score";
}

// Shared by server and browser code: keep this file free of server-only imports.
export const GAMES = [
  {
    slug: "schulte",
    msg: "schulte",
    domain: "attention",
    levels: [4, 5, 6],
    defaultLevel: 5,
    better: "lower",
    unit: "time",
  },
  {
    slug: "n-back",
    msg: "nback",
    domain: "memory",
    levels: [1, 2, 3],
    defaultLevel: 2,
    better: "higher",
    unit: "percent",
  },
  {
    slug: "memory-matrix",
    msg: "memoryMatrix",
    domain: "memory",
    levels: [3, 4, 5],
    defaultLevel: 4,
    better: "higher",
    unit: "percent",
  },
  {
    slug: "stroop-switch",
    msg: "stroopSwitch",
    domain: "flexibility",
    levels: [1, 2, 3],
    defaultLevel: 2,
    better: "higher",
    unit: "percent",
  },
  {
    slug: "symbol-match",
    msg: "symbolMatch",
    domain: "speed",
    levels: [6, 8, 9],
    defaultLevel: 8,
    better: "higher",
    unit: "score",
  },
  {
    slug: "rule-rush",
    msg: "ruleRush",
    domain: "reasoning",
    levels: [1, 2, 3],
    defaultLevel: 1,
    better: "higher",
    unit: "score",
  },
] as const;

/**
 * What every game stores in game_results.detail, so results can be compared across games.
 * Games may add their own extra numeric keys (hits, maxCombo, ...); these stay the same everywhere.
 */
export interface GameDetail {
  /** Wall-clock time from the first trial to the end, in ms. */
  durationMs?: number;
  /** Wrong answers, misses and false alarms combined. */
  mistakes?: number;
  /** Trials, tiles, cells or puzzles that were attempted. */
  total?: number;
  /** Mean time to respond, in ms, where the game measures it. */
  avgReactionMs?: number;
  xpEarned?: number;
  tier?: number;
  [extra: string]: number | undefined;
}

export type GameSlug = (typeof GAMES)[number]["slug"];
export const GAME_SLUGS = GAMES.map((g) => g.slug) as [GameSlug, ...GameSlug[]];

export function getGame(slug: string) {
  return GAMES.find((g) => g.slug === slug);
}

export interface TierResult {
  tier: PerformanceTier;
  percentile: number;
  percentileLabel: string;
  xpBonus: number;
}

/** Translates raw game scores into standard cognitive performance percentiles and Duolingo-style tiers. */
export function evaluateTier(slug: string, level: number, score: number): TierResult {
  switch (slug) {
    case "schulte": {
      // Lower ms is better
      let thresholds = [22000, 32000, 46000]; // 5x5 default
      if (level === 4) thresholds = [12000, 18000, 26000];
      if (level === 6) thresholds = [40000, 60000, 85000];
      if (score <= thresholds[0]) return { tier: "diamond", percentile: 3, percentileLabel: "Top 3%", xpBonus: 25 };
      if (score <= thresholds[1]) return { tier: "gold", percentile: 15, percentileLabel: "Top 15%", xpBonus: 20 };
      if (score <= thresholds[2]) return { tier: "silver", percentile: 35, percentileLabel: "Top 35%", xpBonus: 15 };
      return { tier: "bronze", percentile: 60, percentileLabel: "Top 60%", xpBonus: 10 };
    }
    case "n-back":
    case "stroop-switch":
    case "memory-matrix": {
      // Accuracy % (higher is better)
      if (score >= 92) return { tier: "diamond", percentile: 3, percentileLabel: "Top 3%", xpBonus: 25 };
      if (score >= 82) return { tier: "gold", percentile: 15, percentileLabel: "Top 15%", xpBonus: 20 };
      if (score >= 68) return { tier: "silver", percentile: 35, percentileLabel: "Top 35%", xpBonus: 15 };
      return { tier: "bronze", percentile: 60, percentileLabel: "Top 60%", xpBonus: 10 };
    }
    case "symbol-match": {
      // Net matches completed in 60s
      let thresholds = [50, 38, 26]; // 8 symbols default
      if (level === 6) thresholds = [55, 42, 28];
      if (level === 9) thresholds = [45, 34, 22];
      if (score >= thresholds[0]) return { tier: "diamond", percentile: 3, percentileLabel: "Top 3%", xpBonus: 25 };
      if (score >= thresholds[1]) return { tier: "gold", percentile: 15, percentileLabel: "Top 15%", xpBonus: 20 };
      if (score >= thresholds[2]) return { tier: "silver", percentile: 35, percentileLabel: "Top 35%", xpBonus: 15 };
      return { tier: "bronze", percentile: 60, percentileLabel: "Top 60%", xpBonus: 10 };
    }
    case "rule-rush": {
      // Puzzles solved in 60s
      const thresholds = level === 3 ? [11, 8, 5] : level === 2 ? [14, 10, 6] : [16, 12, 8];
      if (score >= thresholds[0]) return { tier: "diamond", percentile: 3, percentileLabel: "Top 3%", xpBonus: 25 };
      if (score >= thresholds[1]) return { tier: "gold", percentile: 15, percentileLabel: "Top 15%", xpBonus: 20 };
      if (score >= thresholds[2]) return { tier: "silver", percentile: 35, percentileLabel: "Top 35%", xpBonus: 15 };
      return { tier: "bronze", percentile: 60, percentileLabel: "Top 60%", xpBonus: 10 };
    }
    default:
      return { tier: "silver", percentile: 35, percentileLabel: "Top 35%", xpBonus: 15 };
  }
}

/** Formats score according to game type (time, percent, points). */
export function formatScore(slug: string, score: number, locale: string) {
  const game = getGame(slug);
  if (game?.unit === "time" || slug === "schulte") {
    const seconds = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(score / 1000);
    return `${seconds} s`;
  }
  if (game?.unit === "score" || slug === "symbol-match") {
    return `${new Intl.NumberFormat(locale).format(score)} pts`;
  }
  return new Intl.NumberFormat(locale, { style: "percent" }).format(score / 100);
}
