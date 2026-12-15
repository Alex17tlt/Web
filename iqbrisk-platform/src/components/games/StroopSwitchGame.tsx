"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult, type SaveGameResponse } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";
import { GameCelebrationModal } from "./GameCelebrationModal";

const LEVELS = [1, 2, 3];
const TOTAL_TRIALS = 20;

type ColorKey = "red" | "blue" | "green" | "yellow";
type RuleMode = "ink" | "word";

interface ColorItem {
  key: ColorKey;
  textColorClass: string;
  bgColorClass: string;
}

const COLORS: ColorItem[] = [
  { key: "red", textColorClass: "text-red-500", bgColorClass: "bg-red-500 hover:bg-red-600 text-white" },
  { key: "blue", textColorClass: "text-blue-500", bgColorClass: "bg-blue-500 hover:bg-blue-600 text-white" },
  { key: "green", textColorClass: "text-emerald-500", bgColorClass: "bg-emerald-500 hover:bg-emerald-600 text-white" },
  { key: "yellow", textColorClass: "text-amber-500", bgColorClass: "bg-amber-500 hover:bg-amber-600 text-white" },
];

interface Trial {
  wordKey: ColorKey;
  inkKey: ColorKey;
  rule: RuleMode;
}

function makeTrials(level: number): Trial[] {
  const trials: Trial[] = [];
  let currentRule: RuleMode = "ink";

  for (let i = 0; i < TOTAL_TRIALS; i++) {
    if (level === 1) {
      currentRule = "ink";
    } else if (level === 2) {
      if (i > 0 && i % 4 === 0) {
        currentRule = currentRule === "ink" ? "word" : "ink";
      }
    } else {
      // Level 3: frequent switches
      if (i > 0 && Math.random() < 0.45) {
        currentRule = currentRule === "ink" ? "word" : "ink";
      }
    }

    const wordIdx = Math.floor(Math.random() * COLORS.length);
    let inkIdx = Math.floor(Math.random() * COLORS.length);
    // Ensure high incongruency (75% incongruent)
    if (Math.random() < 0.75 && inkIdx === wordIdx) {
      inkIdx = (wordIdx + 1) % COLORS.length;
    }

    trials.push({
      wordKey: COLORS[wordIdx].key,
      inkKey: COLORS[inkIdx].key,
      rule: currentRule,
    });
  }
  return trials;
}

type Props = { bests: Record<number, number | null> };

export function StroopSwitchGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();

  const [level, setLevel] = useState(2);
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [trialIndex, setTrialIndex] = useState(0);
  const [currentTrial, setCurrentTrial] = useState<Trial | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [saveResponse, setSaveResponse] = useState<SaveGameResponse | null>(null);
  const [best, setBest] = useState(bests);
  const [, startTransition] = useTransition();

  const trialsRef = useRef<Trial[]>([]);
  const trialIndexRef = useRef(0);
  const correctCountRef = useRef(0);
  const reactionTimesRef = useRef<number[]>([]);
  const trialStartTimeRef = useRef(0);
  const startedAtRef = useRef(0);
  const levelRef = useRef(level);
  const timeoutIdRef = useRef<number | null>(null);
  const answerHandlerRef = useRef<(color: ColorKey) => void>(() => {});

  function clearTimer() {
    if (timeoutIdRef.current !== null) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
  }

  function handleAnswer(chosenColor: ColorKey) {
    if (phase !== "playing" || !currentTrial) return;
    clearTimer();

    const elapsed = performance.now() - trialStartTimeRef.current;
    reactionTimesRef.current.push(elapsed);

    const targetColor = currentTrial.rule === "ink" ? currentTrial.inkKey : currentTrial.wordKey;
    const isCorrect = chosenColor === targetColor;

    if (isCorrect) {
      correctCountRef.current += 1;
      setCorrectCount(correctCountRef.current);
      setFeedback("correct");
    } else {
      setFeedback("wrong");
    }

    const nextIndex = trialIndexRef.current + 1;
    trialIndexRef.current = nextIndex;

    setTimeout(() => {
      setFeedback(null);
      if (nextIndex >= TOTAL_TRIALS) {
        finishGame();
      } else {
        advanceToTrial(nextIndex);
      }
    }, 180);
  }

  useEffect(() => {
    answerHandlerRef.current = handleAnswer;
  });

  // Keyboard navigation support: 1, 2, 3, 4
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      const keyMap: Record<string, ColorKey> = {
        "1": "red",
        "2": "blue",
        "3": "green",
        "4": "yellow",
        r: "red",
        b: "blue",
        g: "green",
        y: "yellow",
      };
      const color = keyMap[e.key.toLowerCase()];
      if (color) {
        e.preventDefault();
        answerHandlerRef.current(color);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimer();
    };
  }, [phase]);

  function start() {
    clearTimer();
    const trials = makeTrials(level);
    trialsRef.current = trials;
    trialIndexRef.current = 0;
    correctCountRef.current = 0;
    reactionTimesRef.current = [];
    levelRef.current = level;
    startedAtRef.current = Date.now();

    setCorrectCount(0);
    setTrialIndex(0);
    setSaveResponse(null);
    setPhase("playing");

    advanceToTrial(0);
  }

  function advanceToTrial(index: number) {
    setTrialIndex(index);
    const trial = trialsRef.current[index];
    setCurrentTrial(trial);
    trialStartTimeRef.current = performance.now();

    // In Level 3, apply a 2.0s time limit per trial
    if (levelRef.current === 3) {
      timeoutIdRef.current = window.setTimeout(() => {
        handleAnswer("red" === trial.inkKey ? "blue" : "red"); // time expired = count as missed
      }, 2000);
    }
  }

  function finishGame() {
    clearTimer();
    setPhase("done");

    const accuracy = Math.round((correctCountRef.current / TOTAL_TRIALS) * 100);
    setFinalScore(accuracy);

    const times = reactionTimesRef.current;
    const avgReactionMs = times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

    startTransition(async () => {
      const res = await saveGameResult({
        game: "stroop-switch",
        level: levelRef.current,
        score: accuracy,
        detail: {
          correctCount: correctCountRef.current,
          avgReactionMs,
          mistakes: TOTAL_TRIALS - correctCountRef.current,
          total: TOTAL_TRIALS,
          durationMs: Date.now() - startedAtRef.current,
        },
      });

      if ("best" in res) {
        posthog.capture("game_completed", {
          game: "stroop_switch",
          level: levelRef.current,
          score: accuracy,
          correct_count: correctCountRef.current,
          avg_reaction_ms: avgReactionMs,
        });
        setSaveResponse(res);
        setBest((b) => ({ ...b, [levelRef.current]: res.best }));
      }
    });
  }

  const bestScore = best[level];
  const inkItem = currentTrial ? COLORS.find((c) => c.key === currentTrial.inkKey) : null;

  return (
    <div className="card card-glow p-6 md:p-8">
      {/* Level Selection & Best */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label={t("level")}>
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              disabled={phase === "playing"}
              onClick={() => {
                setLevel(lvl);
                setPhase("intro");
                setSaveResponse(null);
              }}
              className={`btn btn-sm ${lvl === level ? "btn-primary" : "btn-secondary"}`}
            >
              {t("stroopSwitch.levelLabel", { level: lvl })}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {bestScore != null ? t("yourBest", { score: formatScore("stroop-switch", bestScore, locale) }) : t("noBest")}
        </p>
      </div>

      {phase === "intro" && (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <p className="mx-auto max-w-md text-muted">{t("stroopSwitch.instructions")}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-6">
            {t("start")}
          </button>
        </div>
      )}

      {phase === "playing" && currentTrial && (
        <div className="mt-6 flex flex-col items-center">
          {/* Header Progress */}
          <div className="flex w-full max-w-md items-center justify-between text-sm font-semibold text-muted">
            <span>{t("stroopSwitch.trial", { current: trialIndex + 1, total: TOTAL_TRIALS })}</span>
            <span className="font-bold text-brand">
              {correctCount} / {trialIndex}
            </span>
          </div>

          {/* Active Cue Pill */}
          <div
            className={`mt-4 rounded-full px-5 py-1.5 text-xs font-black tracking-wider uppercase transition-all duration-200 ${
              currentTrial.rule === "ink"
                ? "bg-brand text-white shadow-[0_0_20px_rgba(49,92,255,0.3)]"
                : "bg-accent text-white shadow-[0_0_20px_rgba(19,184,166,0.3)]"
            }`}
          >
            {currentTrial.rule === "ink" ? t("stroopSwitch.cueInk") : t("stroopSwitch.cueWord")}
          </div>

          {/* Center Word Card */}
          <div
            className={`mt-6 flex h-44 w-full max-w-md items-center justify-center rounded-3xl border-4 bg-surface p-6 shadow-soft transition-all duration-150 ${
              feedback === "correct"
                ? "border-accent bg-accent/10"
                : feedback === "wrong"
                  ? "border-danger bg-danger/10 iq-shake"
                  : "border-line"
            }`}
          >
            <span className={`text-5xl font-black uppercase tracking-wide select-none ${inkItem?.textColorClass ?? ""}`}>
              {t(`stroopSwitch.colors.${currentTrial.wordKey}`)}
            </span>
          </div>

          {/* Color Buttons */}
          <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-4">
            {COLORS.map((c, i) => (
              <button
                key={c.key}
                type="button"
                onClick={() => handleAnswer(c.key)}
                className={`btn py-3.5 text-sm font-black rounded-2xl shadow-soft transition-all duration-150 active:scale-95 ${c.bgColorClass}`}
              >
                <span>{t(`stroopSwitch.colors.${c.key}`)}</span>
                <span className="hidden opacity-60 text-xs sm:inline">[{i + 1}]</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "done" && (
        <GameCelebrationModal
          slug="stroop-switch"
          score={finalScore}
          locale={locale}
          response={saveResponse}
          onPlayAgain={start}
        />
      )}
    </div>
  );
}
