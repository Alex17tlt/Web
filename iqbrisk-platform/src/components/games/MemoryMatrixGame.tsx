"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult, type SaveGameResponse } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";
import { GameCelebrationModal } from "./GameCelebrationModal";

const SIZES = [3, 4, 5];
const TOTAL_ROUNDS = 7;
const nowMs = () => Date.now();

type Phase = "intro" | "memorize" | "recall" | "feedback" | "done";

function getSpanForRound(size: number, roundIndex: number): number {
  if (size === 3) {
    if (roundIndex < 2) return 3;
    if (roundIndex < 4) return 4;
    return 5;
  }
  if (size === 5) {
    if (roundIndex < 2) return 5;
    if (roundIndex < 4) return 6;
    if (roundIndex < 6) return 7;
    return 8;
  }
  // Default size 4 (4x4 = 16)
  if (roundIndex < 2) return 4;
  if (roundIndex < 4) return 5;
  if (roundIndex < 6) return 6;
  return 7;
}

function generatePattern(cellCount: number, span: number): number[] {
  const indices: number[] = [];
  while (indices.length < span) {
    const idx = Math.floor(Math.random() * cellCount);
    if (!indices.includes(idx)) {
      indices.push(idx);
    }
  }
  return indices;
}

type Props = { bests: Record<number, number | null> };

export function MemoryMatrixGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();

  const [size, setSize] = useState(4);
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(0); // 0 to TOTAL_ROUNDS - 1
  const [pattern, setPattern] = useState<number[]>([]);
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  const [wrongCells, setWrongCells] = useState<number[]>([]);
  const [correctTilesCount, setCorrectTilesCount] = useState(0);
  const [totalTargetTiles, setTotalTargetTiles] = useState(0);
  const [mistakesTotal, setMistakesTotal] = useState(0);
  const [best, setBest] = useState(bests);
  const [saveResponse, setSaveResponse] = useState<SaveGameResponse | null>(null);
  const [finalScore, setFinalScore] = useState(0);
  const [, startTransition] = useTransition();

  const timers = useRef<number[]>([]);
  const roundRef = useRef(0);
  const correctCountRef = useRef(0);
  const targetCountRef = useRef(0);
  const mistakesRef = useRef(0);
  const startedAtRef = useRef(0);
  const patternRef = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => clearTimeout(id));
    timers.current.length = 0;
  }

  useEffect(() => {
    return () => clearTimers();
  }, []);

  function start() {
    clearTimers();
    setPhase("memorize");
    setRound(0);
    setCorrectTilesCount(0);
    setTotalTargetTiles(0);
    setMistakesTotal(0);
    setSaveResponse(null);

    roundRef.current = 0;
    correctCountRef.current = 0;
    targetCountRef.current = 0;
    mistakesRef.current = 0;
    startedAtRef.current = nowMs();

    startRound(0);
  }

  function startRound(rIndex: number) {
    clearTimers();
    const cellCount = size * size;
    const span = getSpanForRound(size, rIndex);
    const newPattern = generatePattern(cellCount, span);

    patternRef.current = newPattern;
    setPattern(newPattern);
    setSelectedCells([]);
    setWrongCells([]);
    setPhase("memorize");

    targetCountRef.current += span;
    setTotalTargetTiles(targetCountRef.current);

    // After 1,400ms flash, switch to recall phase
    const timerId = window.setTimeout(() => {
      setPhase("recall");
    }, 1400);
    timers.current.push(timerId);
  }

  function handleCellClick(index: number) {
    if (phase !== "recall") return;
    if (selectedCells.includes(index) || wrongCells.includes(index)) return;

    const isCorrect = patternRef.current.includes(index);

    if (isCorrect) {
      const nextSelected = [...selectedCells, index];
      setSelectedCells(nextSelected);
      correctCountRef.current += 1;
      setCorrectTilesCount(correctCountRef.current);

      // Check if all correct pattern tiles were found
      if (nextSelected.length === patternRef.current.length) {
        finishRound();
      }
    } else {
      const nextWrong = [...wrongCells, index];
      setWrongCells(nextWrong);
      mistakesRef.current += 1;
      setMistakesTotal(mistakesRef.current);

      // Max 3 mistakes in one round triggers round completion
      if (nextWrong.length >= 3) {
        finishRound();
      }
    }
  }

  function finishRound() {
    setPhase("feedback");

    const timerId = window.setTimeout(() => {
      const nextRound = roundRef.current + 1;
      roundRef.current = nextRound;
      setRound(nextRound);

      if (nextRound >= TOTAL_ROUNDS) {
        finishGame();
      } else {
        startRound(nextRound);
      }
    }, 800);
    timers.current.push(timerId);
  }

  function finishGame() {
    setPhase("done");
    const accuracy = targetCountRef.current > 0
      ? Math.round((correctCountRef.current / targetCountRef.current) * 100)
      : 0;
    setFinalScore(accuracy);

    startTransition(async () => {
      const res = await saveGameResult({
        game: "memory-matrix",
        level: size,
        score: accuracy,
        detail: {
          correctTiles: correctCountRef.current,
          totalTiles: targetCountRef.current,
          mistakes: mistakesRef.current,
          total: targetCountRef.current,
          durationMs: nowMs() - startedAtRef.current,
        },
      });

      if ("best" in res) {
        posthog.capture("game_completed", {
          game: "memory_matrix",
          level: size,
          score: accuracy,
          correct_tiles: correctCountRef.current,
          total_tiles: targetCountRef.current,
          mistakes: mistakesRef.current,
        });
        setSaveResponse(res);
        setBest((b) => ({ ...b, [size]: res.best }));
      }
    });
  }

  const bestScore = best[size];
  const maxCells = size * size;

  return (
    <div className="card card-glow p-6 md:p-8">
      {/* Level Selection & Best Score */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label={t("level")}>
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={phase === "memorize" || phase === "recall" || phase === "feedback"}
              onClick={() => {
                setSize(s);
                setPhase("intro");
                setSaveResponse(null);
              }}
              className={`btn btn-sm ${s === size ? "btn-primary" : "btn-secondary"}`}
            >
              {t("memoryMatrix.levelLabel", { size: s })}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {bestScore != null ? t("yourBest", { score: formatScore("memory-matrix", bestScore, locale) }) : t("noBest")}
        </p>
      </div>

      {phase === "intro" && (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <p className="mx-auto max-w-md text-muted">{t("memoryMatrix.instructions")}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-6">
            {t("start")}
          </button>
        </div>
      )}

      {(phase === "memorize" || phase === "recall" || phase === "feedback") && (
        <div className="mt-6 flex flex-col items-center">
          {/* Header Stats */}
          <div className="flex w-full max-w-md items-center justify-between text-sm font-semibold text-muted">
            <span>{t("memoryMatrix.trial", { current: round + 1, total: TOTAL_ROUNDS })}</span>
            <span className={phase === "memorize" ? "text-brand font-bold iq-pulse" : ""}>
              {phase === "memorize" ? "Memorize..." : phase === "recall" ? "Tap the tiles!" : ""}
            </span>
          </div>

          {/* Matrix Arena */}
          <div
            className="mx-auto mt-5 grid w-full max-w-sm gap-2.5 p-3 rounded-3xl border border-line bg-surface-2 shadow-soft"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: maxCells }, (_, i) => {
              const isPatternTile = pattern.includes(i);
              const isSelected = selectedCells.includes(i);
              const isWrong = wrongCells.includes(i);
              const isMissed = phase === "feedback" && isPatternTile && !isSelected;

              let cellStyle = "border-line bg-surface hover:border-brand/40";
              if (phase === "memorize" && isPatternTile) {
                cellStyle = "border-brand bg-brand shadow-[0_0_20px_rgba(49,92,255,0.4)] scale-[0.98]";
              } else if (isSelected) {
                cellStyle = "border-accent bg-accent text-white shadow-soft iq-pop";
              } else if (isWrong) {
                cellStyle = "border-danger bg-danger text-white iq-shake";
              } else if (isMissed) {
                cellStyle = "border-amber-400 bg-amber-400/40 opacity-80";
              }

              return (
                <button
                  key={i}
                  type="button"
                  disabled={phase !== "recall"}
                  onClick={() => handleCellClick(i)}
                  className={`aspect-square rounded-2xl border transition-all duration-150 active:scale-95 ${cellStyle}`}
                />
              );
            })}
          </div>
        </div>
      )}

      {phase === "done" && (
        <GameCelebrationModal
          slug="memory-matrix"
          score={finalScore}
          locale={locale}
          response={saveResponse}
          onPlayAgain={start}
        />
      )}
    </div>
  );
}
