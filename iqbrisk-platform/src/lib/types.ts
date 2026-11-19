export const DOMAINS = ["reasoning", "memory", "attention", "speed", "flexibility"] as const;
export type Domain = (typeof DOMAINS)[number];
export type DomainScores = Record<Domain, number>;
export type Answer = { questionId: string; answerId: string; timeMs: number };