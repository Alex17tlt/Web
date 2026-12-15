// Shared by server and browser code: keep this file free of server-only imports.

export type BadgeCategory = "streak" | "games" | "skills" | "learning" | "milestones";

/** Plain numbers describing a member's history. Built on the server (achievements-db.ts), read by every badge. */
export interface Metrics {
  longestStreak: number;
  gamesPlayed: number;
  gamesTried: number;
  /** Games finished at gold tier or better. */
  goldPlus: number;
  diamonds: number;
  /** Different games with at least one diamond result. */
  diamondGames: number;
  personalBests: number;
  maxGamesInDay: number;
  activeDays30: number;
  /** Largest whole-point skill gain since signup in any single domain. */
  bestDomainGain: number;
  /** Domains with at least +1 since signup. */
  domainsImproved: number;
  /** Domains that reached the practice cap. */
  domainsMastered: number;
  lessonsDone: number;
  coursesFinished: number;
  testsTried: number;
  level: number;
}

export interface BadgeDef {
  /** Stable forever: stored in the database and used for translation keys (achievements.badges.<id>). */
  id: string;
  category: BadgeCategory;
  icon: string;
  /** XP granted once, when unlocked. */
  xp: number;
  target: number;
  progress: (m: Metrics) => number;
}

export const SKILL_MASTERY_GAIN = 20; // matches the lifetime practice cap per domain in skills.ts

const b = (id: string, category: BadgeCategory, icon: string, xp: number, target: number, progress: (m: Metrics) => number): BadgeDef => ({
  id,
  category,
  icon,
  xp,
  target,
  progress,
});

export const BADGES: readonly BadgeDef[] = [
  // Streak
  b("streak_3", "streak", "🔥", 25, 3, (m) => m.longestStreak),
  b("streak_7", "streak", "🔥", 50, 7, (m) => m.longestStreak),
  b("streak_14", "streak", "🔥", 75, 14, (m) => m.longestStreak),
  b("streak_30", "streak", "🔥", 150, 30, (m) => m.longestStreak),
  b("streak_60", "streak", "🔥", 250, 60, (m) => m.longestStreak),
  b("streak_100", "streak", "🔥", 500, 100, (m) => m.longestStreak),
  // Games
  b("games_first", "games", "🎮", 20, 1, (m) => m.gamesPlayed),
  b("games_all_tried", "games", "🧩", 50, 6, (m) => m.gamesTried),
  b("games_10", "games", "🎮", 30, 10, (m) => m.gamesPlayed),
  b("games_50", "games", "🎮", 75, 50, (m) => m.gamesPlayed),
  b("games_100", "games", "🎮", 150, 100, (m) => m.gamesPlayed),
  b("games_250", "games", "🎮", 300, 250, (m) => m.gamesPlayed),
  b("tier_gold_first", "games", "🥇", 30, 1, (m) => m.goldPlus),
  b("tier_diamond_first", "games", "💎", 50, 1, (m) => m.diamonds),
  b("tier_diamond_5", "games", "💎", 100, 5, (m) => m.diamonds),
  b("diamond_every_game", "games", "👑", 250, 6, (m) => m.diamondGames),
  b("personal_bests_10", "games", "📈", 75, 10, (m) => m.personalBests),
  // Skills
  b("skill_first_point", "skills", "🌱", 30, 1, (m) => m.bestDomainGain),
  b("skill_plus_5", "skills", "🌿", 75, 5, (m) => m.bestDomainGain),
  b("skill_mastered", "skills", "🏆", 200, 1, (m) => m.domainsMastered),
  b("skill_all_domains", "skills", "🧠", 100, 5, (m) => m.domainsImproved),
  // Learning
  b("lesson_first", "learning", "📘", 20, 1, (m) => m.lessonsDone),
  b("course_first", "learning", "🎓", 100, 1, (m) => m.coursesFinished),
  b("course_all", "learning", "📚", 300, 4, (m) => m.coursesFinished),
  b("test_first", "learning", "📝", 20, 1, (m) => m.testsTried),
  b("tests_all", "learning", "🗂️", 150, 10, (m) => m.testsTried),
  // Milestones
  b("day_triple", "milestones", "⚡", 30, 3, (m) => m.maxGamesInDay),
  b("active_20_of_30", "milestones", "📅", 150, 20, (m) => m.activeDays30),
  b("level_3", "milestones", "⭐", 50, 3, (m) => m.level),
  b("level_6", "milestones", "🌟", 200, 6, (m) => m.level),
];

export const BADGE_CATEGORIES: readonly BadgeCategory[] = ["streak", "games", "skills", "learning", "milestones"];

export const getBadge = (id: string) => BADGES.find((x) => x.id === id);

export const isUnlocked = (def: BadgeDef, m: Metrics) => def.progress(m) >= def.target;

/** Ids of badges the metrics satisfy. */
export const unlockedIds = (m: Metrics) => BADGES.filter((x) => isUnlocked(x, m)).map((x) => x.id);

/** The unearned badge the member is closest to, by fraction of its target. */
export function nextUp(m: Metrics, earned: ReadonlySet<string>): { badge: BadgeDef; current: number } | null {
  let best: { badge: BadgeDef; current: number; fraction: number } | null = null;
  for (const badge of BADGES) {
    if (earned.has(badge.id)) continue;
    const current = Math.min(badge.target, badge.progress(m));
    const fraction = current / badge.target;
    if (!best || fraction > best.fraction) best = { badge, current, fraction };
  }
  return best ? { badge: best.badge, current: best.current } : null;
}
