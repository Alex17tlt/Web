"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult, type SaveGameResponse } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";
import { GameCelebrationModal } from "./GameCelebrationModal";

const SYMBOL_LEVELS = [6, 8, 9];
const GAME_DURATION_SEC = 60;

const ALL_SYMBOLS = [
  { digit: 1, symbol: "✦" },
  { digit: 2, symbol: "▲" },
  { digit: 3, symbol: "●" },
  { digit: 4, symbol: "◆" },
  { digit: 5, symbol: "✖" },
  { digit: 6, symbol: "⬟" },
  { digit: 7, symbol: "⬡" },
  { digit: 8, symbol: "✱" },
  { digit: 9, symbol: "◈" },
];

type Props = { bests: Record<number, number | null> };

export function SymbolMatchGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();

  const [symbolCount, setSymbolCount] = useState(8);
  const [phase, setPhase] = useState<"intro" | "playing" | "done">("intro");
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_SEC);
  const [currentSymbolIndex, setCurrentSymbolIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [finalScore, setFinalScore] = useState(0);
  const [saveResponse, setSaveResponse] = useState<SaveGameResponse | null>(null);
  const [best, setBest] = useState(bests);
  const [, startTransition] = useTransition();

  const activePairs = ALL_SYMBOLS.slice(0, symbolCount);

  const timerRef = useRef<number | null>(null);
  const currentSymbolRef = useRef(0);
  const correctCountRef = useRef(0);
  const mistakesRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const symbolCountRef = useRef(symbolCount);
  const answerHandlerRef = useRef<(digit: number) => void>(() => {});

  function nextRandomSymbol(count: number, previous: number): number {
    let next: number;
    do {
      next = Math.floor(Math.random() * count);
    } while (count > 1 && next === previous);
    return next;
  }

  function handleDigitInput(digit: number) {
    if (phase !== "playing") return;

    const targetDigit = activePairs[currentSymbolRef.current].digit;
    const isCorrect = digit === targetDigit;

    if (isCorrect) {
      correctCountRef.current += 1;
      setCorrectCount(correctCountRef.current);

      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
      }
      setCombo(comboRef.current);
      setFeedback("correct");
    } else {
      mistakesRef.current += 1;
      setMistakes(mistakesRef.current);
      comboRef.current = 0;
      setCombo(0);
      setFeedback("wrong");
    }

    // Advance to next symbol with instant response
    const nextIdx = nextRandomSymbol(symbolCountRef.current, currentSymbolRef.current);
    currentSymbolRef.current = nextIdx;
    setCurrentSymbolIndex(nextIdx);

    setTimeout(() => setFeedback(null), 120);
  }

  useEffect(() => {
    answerHandlerRef.current = handleDigitInput;
  });

  // Physical keyboard support for 1-9
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= symbolCountRef.current) {
        e.preventDefault();
        answerHandlerRef.current(num);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  function start() {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
    }

    correctCountRef.current = 0;
    mistakesRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    symbolCountRef.current = symbolCount;

    setCorrectCount(0);
    setMistakes(0);
    setCombo(0);
    setTimeLeft(GAME_DURATION_SEC);
    setSaveResponse(null);

    const firstSymbol = Math.floor(Math.random() * symbolCount);
    currentSymbolRef.current = firstSymbol;
    setCurrentSymbolIndex(firstSymbol);
    setPhase("playing");

    const startTime = Date.now();
    const intervalId = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
      const remaining = Math.max(0, GAME_DURATION_SEC - elapsedSec);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(intervalId);
        finishGame();
      }
    }, 250);
    timerRef.current = intervalId;
  }

  function finishGame() {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPhase("done");

    const score = correctCountRef.current;
    setFinalScore(score);

    startTransition(async () => {
      const res = await saveGameResult({
        game: "symbol-match",
        level: symbolCountRef.current,
        score,
        detail: {
          correctMatches: correctCountRef.current,
          mistakes: mistakesRef.current,
          maxCombo: maxComboRef.current,
          total: correctCountRef.current + mistakesRef.current,
          durationMs: GAME_DURATION_SEC * 1000,
        },
      });

      if ("best" in res) {
        posthog.capture("game_completed", {
          game: "symbol_match",
          level: symbolCountRef.current,
          score,
          correct_matches: correctCountRef.current,
          mistakes: mistakesRef.current,
          max_combo: maxComboRef.current,
        });
        setSaveResponse(res);
        setBest((b) => ({ ...b, [symbolCountRef.current]: res.best }));
      }
    });
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const bestScore = best[symbolCount];
  const targetPair = activePairs[currentSymbolIndex];

  return (
    <div className="card card-glow p-6 md:p-8">
      {/* Level Selection & Best */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label={t("level")}>
          {SYMBOL_LEVELS.map((cnt) => (
            <button
              key={cnt}
              type="button"
              disabled={phase === "playing"}
              onClick={() => {
                setSymbolCount(cnt);
                setPhase("intro");
                setSaveResponse(null);
              }}
              className={`btn btn-sm ${cnt === symbolCount ? "btn-primary" : "btn-secondary"}`}
            >
              {t("symbolMatch.levelLabel", { count: cnt })}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {bestScore != null ? t("yourBest", { score: formatScore("symbol-match", bestScore, locale) }) : t("noBest")}
        </p>
      </div>

      {phase === "intro" && (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <p className="mx-auto max-w-md text-muted">{t("symbolMatch.instructions")}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-6">
            {t("start")}
          </button>
        </div>
      )}

      {phase === "playing" && targetPair && (
        <div className="mt-6 flex flex-col items-center">
          {/* Top Live Stats Bar */}
          <div className="flex w-full max-w-lg items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted uppercase">{t("symbolMatch.timeLeft")}:</span>
              <span className={`text-xl font-black tabular-nums ${timeLeft <= 10 ? "text-danger iq-pulse" : "text-brand"}`}>
                {timeLeft}s
              </span>
            </div>

            {combo >= 3 && (
              <span className="rounded-full bg-accent/20 border border-accent/40 px-3 py-0.5 text-xs font-extrabold text-accent iq-pop">
                🔥 {combo} Streak!
              </span>
            )}

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted uppercase">{t("symbolMatch.matches")}:</span>
              <span className="text-xl font-black text-ink tabular-nums">{correctCount}</span>
            </div>
          </div>

          {/* Reference Key Table */}
          <div className="mt-4 flex w-full max-w-lg flex-wrap items-center justify-center gap-2 rounded-2xl border border-line bg-surface-2 p-3 shadow-soft">
            {activePairs.map((p) => (
              <div
                key={p.digit}
                className="flex flex-col items-center rounded-xl border border-line bg-surface px-2.5 py-1 text-center shadow-xs"
              >
                <span className="text-base font-black text-brand">{p.digit}</span>
                <span className="text-xl leading-none text-ink select-none">{p.symbol}</span>
              </div>
            ))}
          </div>

          {/* Central Target Glyph Card */}
          <div
            className={`mt-6 flex h-40 w-40 items-center justify-center rounded-3xl border-4 bg-surface shadow-soft transition-all duration-100 ${
              feedback === "correct"
                ? "border-accent bg-accent/10 shadow-[0_0_30px_rgba(19,184,166,0.3)]"
                : feedback === "wrong"
                  ? "border-danger bg-danger/10 shadow-[0_0_30px_rgba(229,72,77,0.3)] iq-shake"
                  : "border-line"
            }`}
          >
            <span className="text-7xl font-extrabold text-ink select-none iq-pop">
              {targetPair.symbol}
            </span>
          </div>

          {/* Digit Keypad Buttons */}
          <div className="mt-6 grid w-full max-w-lg grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {activePairs.map((p) => (
              <button
                key={p.digit}
                type="button"
                onClick={() => handleDigitInput(p.digit)}
                className="btn btn-secondary flex-col py-3 text-lg font-black active:scale-95"
              >
                <span>{p.digit}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "done" && (
        <GameCelebrationModal
          slug="symbol-match"
          score={finalScore}
          locale={locale}
          response={saveResponse}
          onPlayAgain={start}
        />
      )}
    </div>
  );
}
