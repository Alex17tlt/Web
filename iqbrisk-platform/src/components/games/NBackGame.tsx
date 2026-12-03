"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";

const LEVELS = [1, 2, 3];
const LETTERS = "BCDFGHKLMNPQRSTV";
const TRIALS = 20; // scored trials; the first n letters can't be targets
const LEAD_MS = 600;
const SHOW_MS = 1000;
const TRIAL_MS = 2500;
const TARGET_RATE = 0.3;

function makeSequence(n: number) {
  const seq: string[] = [];
  for (let i = 0; i < TRIALS + n; i++) {
    if (i >= n && Math.random() < TARGET_RATE) {
      seq.push(seq[i - n]);
      continue;
    }
    let c: string;
    do c = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    while (i >= n && c === seq[i - n]); // non-targets must really differ
    seq.push(c);
  }
  return seq;
}

type Result = { accuracy: number; hits: number; misses: number; falseAlarms: number };
type Props = { bests: Record<number, number | null> };

export function NBackGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();
  const [level, setLevel] = useState(2);
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [index, setIndex] = useState(-1);
  const [letter, setLetter] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"hit" | "wrong" | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [best, setBest] = useState(bests);
  const [, startTransition] = useTransition();

  // Refs: read by timers and the keyboard handler, which outlive a single render
  const seqRef = useRef<string[]>([]);
  const respRef = useRef<boolean[]>([]);
  const timers = useRef<number[]>([]);
  const indexRef = useRef(-1);
  const levelRef = useRef(level);
  const playingRef = useRef(false);
  const respondRef = useRef<() => void>(() => {});

  function clearTimers() {
    timers.current.forEach((id) => clearTimeout(id));
    timers.current.length = 0;
  }

  function respond() {
    const i = indexRef.current;
    if (!playingRef.current || i < 0 || respRef.current[i]) return;
    respRef.current[i] = true;
    const n = levelRef.current;
    const isTarget = i >= n && seqRef.current[i] === seqRef.current[i - n];
    setFeedback(isTarget ? "hit" : "wrong");
  }

  useEffect(() => {
    respondRef.current = respond;
  });

  useEffect(() => {
    const list = timers.current;
    const onKey = (e: KeyboardEvent) => {
      if (!playingRef.current || (e.code !== "Space" && e.key.toLowerCase() !== "m")) return;
      e.preventDefault();
      respondRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      list.forEach((id) => clearTimeout(id)); // leaving the page mid-game
    };
  }, []);

  function start() {
    clearTimers();
    const seq = makeSequence(level);
    seqRef.current = seq;
    respRef.current = seq.map(() => false);
    levelRef.current = level;
    indexRef.current = -1;
    playingRef.current = true;
    setPhase("playing");
    setResult(null);
    setIsBest(false);
    setIndex(-1);
    setLetter(null);
    setFeedback(null);

    seq.forEach((c, i) => {
      const at = LEAD_MS + i * TRIAL_MS;
      timers.current.push(
        window.setTimeout(() => {
          indexRef.current = i;
          setIndex(i);
          setLetter(c);
          setFeedback(null);
        }, at),
      );
      timers.current.push(window.setTimeout(() => setLetter(null), at + SHOW_MS));
    });
    timers.current.push(window.setTimeout(finish, LEAD_MS + seq.length * TRIAL_MS));
  }

  function finish() {
    playingRef.current = false;
    const seq = seqRef.current;
    const resp = respRef.current;
    const n = levelRef.current;
    let hits = 0;
    let misses = 0;
    let falseAlarms = 0;
    let correctRejections = 0;
    seq.forEach((c, i) => {
      const target = i >= n && c === seq[i - n];
      if (target) {
        if (resp[i]) hits++;
        else misses++;
      } else if (resp[i]) falseAlarms++;
      else if (i >= n) correctRejections++;
    });
    const total = hits + misses + falseAlarms + correctRejections;
    const accuracy = total ? Math.round(((hits + correctRejections) / total) * 100) : 0;

    indexRef.current = -1;
    setIndex(-1);
    setLetter(null);
    setPhase("done");
    setResult({ accuracy, hits, misses, falseAlarms });
    startTransition(async () => {
      const res = await saveGameResult({ game: "n-back", level: n, score: accuracy, detail: { hits, misses, falseAlarms } });
      if ("best" in res) {
        posthog.capture("game_completed", {
          game: "n_back",
          level: n,
          score: accuracy,
          hits,
          misses,
          false_alarms: falseAlarms,
        });
        setIsBest(res.isBest);
        setBest((b) => ({ ...b, [n]: res.best }));
      }
    });
  }

  const total = TRIALS + level;
  const bestScore = best[level];
  const ring =
    feedback === "hit"
      ? "border-accent bg-accent/10 shadow-[0_0_30px_rgba(19,184,166,0.3)]"
      : feedback === "wrong"
        ? "border-danger bg-danger/10 shadow-[0_0_30px_rgba(229,72,77,0.3)] iq-shake"
        : "border-line bg-surface shadow-soft";

  return (
    <div className="card card-glow p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label={t("level")}>
          {LEVELS.map((n) => (
            <button
              key={n}
              type="button"
              disabled={phase === "playing"}
              onClick={() => {
                setLevel(n);
                setPhase("intro");
                setResult(null);
              }}
              className={`btn btn-sm ${n === level ? "btn-primary" : "btn-secondary"}`}
            >
              {t("nback.levelLabel", { n })}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {bestScore != null ? t("yourBest", { score: formatScore("n-back", bestScore, locale) }) : t("noBest")}
        </p>
      </div>

      {phase === "intro" && (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <p className="mx-auto max-w-md text-muted">{t("nback.instructions", { n: level })}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-6">
            {t("start")}
          </button>
        </div>
      )}

      {phase === "playing" && (
        <div className="mt-6 flex flex-col items-center">
          <p className="text-sm font-semibold text-muted">{t("nback.trial", { current: Math.max(index + 1, 1), total })}</p>
          <div className={`mt-4 grid h-40 w-40 place-items-center rounded-3xl border-4 text-7xl font-extrabold select-none transition-all duration-200 ${ring}`}>
            <span className={letter ? "iq-pop inline-block" : "opacity-0"}>{letter ?? ""}</span>
          </div>
          <button type="button" onClick={respond} className="btn btn-primary mt-6 min-w-48">
            {t("nback.match")}
          </button>
        </div>
      )}

      {phase === "done" && result && (
        <div className="mt-6 text-center iq-pop">
          {isBest && (
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-1.5 text-sm font-extrabold text-brand iq-pulse">
              ✨ {t("newBest")} ✨
            </div>
          )}
          <p className="mt-1 text-muted">
            {t("nback.done", {
              accuracy: formatScore("n-back", result.accuracy, locale),
              hits: result.hits,
              misses: result.misses,
              falseAlarms: result.falseAlarms,
            })}
          </p>
          <button type="button" onClick={start} className="btn btn-primary mt-4">
            {t("again")}
          </button>
        </div>
      )}
    </div>
  );
}
