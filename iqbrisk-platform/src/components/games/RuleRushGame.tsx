"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult, type SaveGameResponse } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";
import { generatePuzzle, PALETTE, type Puzzle, type Rng } from "@/lib/rule-rush";
import { GameCelebrationModal } from "./GameCelebrationModal";
import { RuleRushShape } from "./RuleRushShape";

const LEVELS = [1, 2, 3] as const;
const LEVEL_KEYS = { 1: "levelEasy", 2: "levelMedium", 3: "levelHard" } as const;
const DURATION_SEC = 60;
const NEXT_DELAY_MS = 380;

type Props = { bests: Record<number, number | null> };
type Picked = { index: number; correct: boolean };
type Spark = { id: number; dx: number; dy: number; color: string };

export function RuleRushGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();

  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [solved, setSolved] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [saveResponse, setSaveResponse] = useState<SaveGameResponse | null>(null);
  const [best, setBest] = useState(bests);
  const [, startTransition] = useTransition();

  const rngRef = useRef<Rng | null>(null);
  const levelRef = useRef<1 | 2 | 3>(1);
  const phaseRef = useRef<"intro" | "playing" | "done">("intro");
  const solvedRef = useRef(0);
  const mistakesRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const lockedRef = useRef(false);
  const nextTimer = useRef<number | null>(null);
  const sparkId = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(false);
  const puzzleRef = useRef<Puzzle | null>(null);

  useEffect(() => {
    rngRef.current = Math.random;
    return () => {
      if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
    };
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
    puzzleRef.current = puzzle;
    soundRef.current = soundOn;
  });

  const blip = useCallback((freq: number) => {
    const ctx = audioRef.current;
    if (!soundRef.current || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }, []);

  function toggleSound() {
    if (!soundOn && !audioRef.current && typeof window !== "undefined") {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) audioRef.current = new Ctor();
    }
    setSoundOn((v) => !v);
  }

  function answer(index: number) {
    const current = puzzleRef.current;
    if (phaseRef.current !== "playing" || lockedRef.current || !current) return;
    lockedRef.current = true;
    const correct = index === current.answerIndex;

    if (correct) {
      solvedRef.current += 1;
      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) maxComboRef.current = comboRef.current;
      setSolved(solvedRef.current);
      blip(440 + Math.min(comboRef.current, 10) * 40);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
      if (comboRef.current >= 3) {
        const burst: Spark[] = Array.from({ length: 10 }, () => ({
          id: ++sparkId.current,
          dx: Math.round((Math.random() - 0.5) * 220),
          dy: Math.round(-30 - Math.random() * 120),
          color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        }));
        setSparks(burst);
        window.setTimeout(() => setSparks([]), 700);
      }
    } else {
      mistakesRef.current += 1;
      comboRef.current = 0;
      blip(260);
    }
    setCombo(comboRef.current);
    setPicked({ index, correct });

    nextTimer.current = window.setTimeout(() => {
      lockedRef.current = false;
      if (phaseRef.current !== "playing" || !rngRef.current) return;
      setPicked(null);
      setPuzzle(generatePuzzle(levelRef.current, rngRef.current));
      setRound((r) => r + 1);
    }, NEXT_DELAY_MS);
  }

  const answerRef = useRef(answer);
  useEffect(() => {
    answerRef.current = answer;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        answerRef.current(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const finishRef = useRef<() => void>(() => {});
  useEffect(() => {
    finishRef.current = () => {
      if (phaseRef.current !== "playing") return;
      if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
      lockedRef.current = true;
      phaseRef.current = "done";
      setPhase("done");
      setPicked(null);
      const score = solvedRef.current;
      setFinalScore(score);
      startTransition(async () => {
        const res = await saveGameResult({
          game: "rule-rush",
          level: levelRef.current,
          score,
          detail: {
            solved: score,
            mistakes: mistakesRef.current,
            maxCombo: maxComboRef.current,
            total: score + mistakesRef.current,
            durationMs: DURATION_SEC * 1000,
          },
        });
        if ("best" in res) {
          posthog.capture("game_completed", {
            game: "rule_rush",
            level: levelRef.current,
            score,
            mistakes: mistakesRef.current,
            max_combo: maxComboRef.current,
          });
          setSaveResponse(res);
          setBest((b) => ({ ...b, [levelRef.current]: res.best }));
        }
      });
    };
  });

  useEffect(() => {
    if (phase !== "playing") return;
    const startedAt = performance.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, DURATION_SEC - Math.floor((performance.now() - startedAt) / 1000));
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        finishRef.current();
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase]);

  function start() {
    if (!rngRef.current) return;
    if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
    levelRef.current = level;
    solvedRef.current = 0;
    mistakesRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    lockedRef.current = false;
    phaseRef.current = "playing";
    setSolved(0);
    setCombo(0);
    setPicked(null);
    setSparks([]);
    setSaveResponse(null);
    setTimeLeft(DURATION_SEC);
    setPuzzle(generatePuzzle(level, rngRef.current));
    setRound((r) => r + 1);
    setPhase("playing");
  }

  const hue = 220 + ((combo * 14) % 140);
  const comboFill = ((combo % 5) / 5) * 100;
  const bestScore = best[level];

  return (
    <div className="card card-glow relative overflow-hidden p-5 md:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-[background] duration-700"
        style={{ background: `radial-gradient(circle at 50% -10%, hsl(${hue} 90% 60% / 0.22), transparent 62%)` }}
      />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="group" aria-label={t("level")}>
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                disabled={phase === "playing"}
                onClick={() => {
                  setLevel(l);
                  setPhase("intro");
                  setSaveResponse(null);
                }}
                className={`btn btn-sm ${l === level ? "btn-primary" : "btn-secondary"}`}
              >
                {t(`ruleRush.${LEVEL_KEYS[l]}`)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted">
              {bestScore != null ? t("yourBest", { score: formatScore("rule-rush", bestScore, locale) }) : t("noBest")}
            </p>
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? t("ruleRush.soundOn") : t("ruleRush.soundOff")}
              title={soundOn ? t("ruleRush.soundOn") : t("ruleRush.soundOff")}
              className="btn btn-secondary btn-sm"
            >
              {soundOn ? "🔊" : "🔈"}
            </button>
          </div>
        </div>

        {phase === "intro" && (
          <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
            <div className="mx-auto mb-4 flex max-w-xs justify-center gap-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <RuleRushShape
                  key={i}
                  className="rr-float h-14 w-14"
                  state={{ kind: "star", rot: i, color: i, size: 1, dots: i }}
                />
              ))}
            </div>
            <p className="mx-auto max-w-md text-muted">{t("ruleRush.instructions")}</p>
            <button type="button" onClick={start} className="btn btn-primary mt-6">
              {t("start")}
            </button>
          </div>
        )}

        {phase === "playing" && puzzle && (
          <div className="mt-6 flex flex-col items-center">
            {/* Time bar */}
            <div className="track h-2.5 w-full max-w-xl" role="progressbar" aria-valuemin={0} aria-valuemax={DURATION_SEC} aria-valuenow={timeLeft} aria-label={t("ruleRush.timeLeft")}>
              <div
                className="fill h-full rounded-full transition-[width] duration-1000 ease-linear"
                style={{ width: `${(timeLeft / DURATION_SEC) * 100}%`, animation: "none" }}
              />
            </div>

            {/* Score and combo */}
            <div className="mt-3 flex w-full max-w-xl items-center justify-between gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-bold uppercase text-muted">{t("ruleRush.solved")}</span>
                <span className="text-2xl font-black tabular-nums">{solved}</span>
              </div>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                {combo >= 2 && (
                  <span key={combo} className="iq-pop text-sm font-extrabold text-accent">
                    🔥 {t("ruleRush.combo", { count: combo })}
                  </span>
                )}
                <div className="track h-2 w-24 shrink-0" aria-hidden="true">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${combo > 0 && comboFill === 0 ? 100 : comboFill}%`,
                      background: `linear-gradient(90deg, hsl(${hue} 90% 60%), hsl(${hue + 40} 90% 62%))`,
                      boxShadow: combo >= 5 ? `0 0 14px hsl(${hue} 90% 60% / 0.8)` : "none",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* The three frames and the missing one */}
            <p className="mt-5 text-sm font-bold text-muted">{t("ruleRush.whatNext")}</p>
            <div key={`frames-${round}`} className="relative mt-3 grid w-full max-w-xl grid-cols-4 gap-2.5 sm:gap-4">
              {puzzle.frames.map((frame, i) => (
                <div
                  key={i}
                  className="rr-deal rr-hop flex aspect-square items-center justify-center rounded-2xl border border-line bg-surface p-1.5 shadow-soft"
                  style={{ ["--i" as string]: i }}
                >
                  <RuleRushShape state={frame} className="h-full w-full" />
                </div>
              ))}
              <div
                className={`rr-deal flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed bg-surface p-1.5 ${
                  picked ? (picked.correct ? "border-accent" : "border-amber-400") : "rr-hop border-brand/50"
                }`}
                style={{ ["--i" as string]: 3 }}
              >
                {picked ? (
                  <RuleRushShape state={puzzle.options[puzzle.answerIndex]} className="iq-pop h-full w-full" />
                ) : (
                  <span className="text-3xl font-black text-brand" aria-hidden="true">?</span>
                )}
              </div>

              {/* Streak sparkle */}
              <div className="pointer-events-none absolute right-[12%] top-1/2" aria-hidden="true">
                {sparks.map((s) => (
                  <i
                    key={s.id}
                    className="rr-burst absolute block h-2.5 w-2.5 rounded-full"
                    style={{ background: s.color, ["--dx" as string]: `${s.dx}px`, ["--dy" as string]: `${s.dy}px` }}
                  />
                ))}
              </div>
            </div>

            <p className="mt-3 h-5 text-sm font-bold text-accent" aria-live="polite">
              {picked ? (picked.correct ? t("ruleRush.feedbackGood") : t("ruleRush.feedbackTry")) : ""}
            </p>

            {/* Options */}
            <div key={`options-${round}`} className="mt-3 grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {puzzle.options.map((option, i) => {
                const isPicked = picked?.index === i;
                const reveal = picked && !picked.correct && i === puzzle.answerIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!!picked}
                    onClick={() => answer(i)}
                    aria-label={t("ruleRush.optionLabel", { n: i + 1 })}
                    className={`rr-deal ${isPicked && !picked.correct ? "rr-wobble" : "rr-float"} flex aspect-square items-center justify-center rounded-3xl border-2 bg-surface p-3 shadow-soft transition-transform active:scale-95 ${
                      isPicked && picked.correct
                        ? "border-accent shadow-[0_0_26px_rgba(19,184,166,0.45)]"
                        : reveal
                          ? "border-amber-400 shadow-[0_0_22px_rgba(255,176,32,0.4)]"
                          : "border-line hover:border-brand/60"
                    }`}
                    style={{ ["--i" as string]: i }}
                  >
                    <RuleRushShape state={option} className="h-full w-full" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === "done" && (
          <GameCelebrationModal slug="rule-rush" score={finalScore} locale={locale} response={saveResponse} onPlayAgain={start} />
        )}
      </div>
    </div>
  );
}
