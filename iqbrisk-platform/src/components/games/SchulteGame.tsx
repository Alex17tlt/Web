"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import posthog from "posthog-js";
import { saveGameResult } from "@/app/(platform)/games/actions";
import { formatScore } from "@/lib/games";

const SIZES = [4, 5, 6];

function elapsedSince(startedAt: number) {
  return Date.now() - startedAt;
}

function shuffled(count: number) {
  const a = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Props = { bests: Record<number, number | null> };

export function SchulteGame({ bests }: Props) {
  const t = useTranslations("games");
  const locale = useLocale();
  const [size, setSize] = useState(5);
  const [cells, setCells] = useState<number[]>([]);
  const [next, setNext] = useState(1);
  const [mistakes, setMistakes] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [doneMs, setDoneMs] = useState<number | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [wrong, setWrong] = useState<number | null>(null);
  const [best, setBest] = useState(bests);
  const [, startTransition] = useTransition();

  const max = size * size;
  const playing = startedAt !== null && doneMs === null;

  useEffect(() => {
    if (startedAt === null || doneMs !== null) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt), 100);
    return () => clearInterval(id);
  }, [startedAt, doneMs]);

  function start() {
    setCells(shuffled(size * size));
    setNext(1);
    setMistakes(0);
    setElapsed(0);
    setDoneMs(null);
    setIsBest(false);
    setStartedAt(Date.now());
  }

  function pickSize(s: number) {
    setSize(s);
    setCells([]);
    setStartedAt(null);
    setDoneMs(null);
    setElapsed(0);
    setMistakes(0);
  }

  function tap(n: number) {
    if (!playing || startedAt === null || n < next) return;
    if (n !== next) {
      setMistakes((m) => m + 1);
      setWrong(n);
      setTimeout(() => setWrong(null), 300);
      return;
    }
    if (n < max) {
      setNext(n + 1);
      return;
    }
    const ms = elapsedSince(startedAt);
    setNext(n + 1);
    setElapsed(ms);
    setDoneMs(ms);
    startTransition(async () => {
      const res = await saveGameResult({ game: "schulte", level: size, score: ms, detail: { mistakes } });
      if ("best" in res) {
        posthog.capture("game_completed", {
          game: "schulte",
          level: size,
          completion_time_ms: ms,
          mistakes,
        });
        setIsBest(res.isBest);
        setBest((b) => ({ ...b, [size]: res.best }));
      }
    });
  }

  const bestScore = best[size];

  return (
    <div className="card card-glow p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label={t("level")}>
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={playing}
              onClick={() => pickSize(s)}
              className={`btn btn-sm ${s === size ? "btn-primary" : "btn-secondary"}`}
            >
              {t("schulte.levelLabel", { size: s })}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {bestScore != null ? t("yourBest", { score: formatScore("schulte", bestScore, locale) }) : t("noBest")}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Stat label={t("time")} value={formatScore("schulte", elapsed, locale)} />
        <Stat label={t("schulte.next")} value={playing ? String(next) : "–"} />
        <Stat label={t("mistakes")} value={String(mistakes)} />
      </div>

      {cells.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <p className="mx-auto max-w-md text-muted">{t("schulte.instructions", { max })}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-6">
            {t("start")}
          </button>
        </div>
      ) : (
        <div className="mx-auto mt-6 grid max-w-md gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {cells.map((n) => {
            const found = n < next;
            const style = found
              ? "border-transparent bg-brand-soft text-brand/40 scale-[0.96] opacity-60"
              : wrong === n
                ? "border-danger bg-red-100 text-danger dark:bg-red-950/60 dark:text-red-300 iq-shake"
                : "border-line bg-surface hover:bg-surface-2 hover:border-brand/40 active:scale-95";
            return (
              <button
                key={n}
                type="button"
                onClick={() => tap(n)}
                disabled={!playing}
                className={`aspect-square rounded-2xl border text-lg font-extrabold tabular-nums transition-all duration-150 sm:text-2xl ${style}`}
              >
                {n}
              </button>
            );
          })}
        </div>
      )}

      {doneMs !== null && (
        <div className="mt-6 text-center iq-pop">
          {isBest && (
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-1.5 text-sm font-extrabold text-brand iq-pulse">
              ✨ {t("newBest")} ✨
            </div>
          )}
          <p className="mt-1 text-muted">{t("schulte.done", { time: formatScore("schulte", doneMs, locale), mistakes })}</p>
          <button type="button" onClick={start} className="btn btn-primary mt-4">
            {t("again")}
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line/60 bg-surface-2 p-3 transition-all hover:border-brand/30">
      <p className="text-xs font-bold tracking-wider text-muted uppercase">{label}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
