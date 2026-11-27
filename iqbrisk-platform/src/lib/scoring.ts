import quizFile from "../../content/quiz.json";
import { DOMAINS, type Answer, type Domain, type DomainScores } from "./types";

type AnswerKey = Record<string, { correct: string; domain: Domain }>;

type QuizQuestion = { id: string; correct?: string; domain?: string; options?: { id: string }[] };
type QuizFile = { order?: string[]; questions?: QuizQuestion[] };
const QUIZ_FILE = quizFile as QuizFile;
const DOMAIN_SET = new Set<string>(DOMAINS);

/** Correct answers for questions still listed in content/quiz.json `order`. */
function answerKeyFromQuiz(file: QuizFile = QUIZ_FILE): AnswerKey {
  const byId = new Map((file.questions ?? []).map((q) => [q.id, q]));
  const seen = new Set<string>();
  const key: AnswerKey = {};
  for (const id of file.order ?? []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const q = byId.get(id);
    if (!q) continue;
    const optionIds = new Set((q.options ?? []).map((o) => o.id));
    if (!q.correct || !optionIds.has(q.correct) || !q.domain || !DOMAIN_SET.has(q.domain)) {
      throw new Error(`content/quiz.json: ${id} has no valid correct option`);
    }
    key[id] = { correct: q.correct, domain: q.domain as Domain };
  }
  return key;
}

const ANSWER_KEY = answerKeyFromQuiz();

export type ScoreResult = { iq: number; percentile: number; domains: DomainScores };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function normalCdf(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function median(values: number[]) {
  if (values.length === 0) return 25_000;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * PLACEHOLDER SCORING – replace this function once the real method is decided.
 * accuracy (+/- small speed bonus) → z-score → IQ, then +5 and clamped to 103–145.
 * Domain scores are shown on a 35–99 scale.
 */
export function scoreAttempt(answers: Answer[], key: AnswerKey = ANSWER_KEY): ScoreResult {
  const questionIds = Object.keys(key);
  if (questionIds.length === 0) throw new Error("content/quiz.json has no scored questions");

  const given = new Map(answers.map((a) => [a.questionId, a.answerId]));
  const perDomain = Object.fromEntries(DOMAINS.map((d) => [d, { total: 0, correct: 0 }])) as Record<
    Domain,
    { total: number; correct: number }
  >;

  let correct = 0;
  for (const id of questionIds) {
    const { correct: right, domain } = key[id];
    const bucket = perDomain[domain];
    if (!bucket) continue;
    bucket.total++;
    if (given.get(id) === right) {
      bucket.correct++;
      correct++;
    }
  }

  const accuracy = correct / questionIds.length;
  const medianSec = median(answers.map((a) => a.timeMs)) / 1000;
  const speedBonus = clamp((25 - medianSec) / 300, -0.05, 0.05); // ≤10s/answer: +5%, ≥40s: −5%

  const z = (clamp(accuracy + speedBonus, 0, 1) - 0.5) / 0.2;
  const iq = Math.round(clamp(100 + 15 * z + 5, 103, 145));
  const percentile = Math.round(clamp(normalCdf((iq - 100) / 15) * 100, 1, 99));

  const domains = {} as DomainScores;
  for (const d of DOMAINS) {
    const { total, correct: c } = perDomain[d];
    let acc = total > 0 ? c / total : accuracy;
    if (d === "speed" && total === 0) acc = clamp(accuracy + speedBonus * 4, 0, 1);
    domains[d] = Math.round(35 + 64 * acc);
  }

  return { iq, percentile, domains };
}