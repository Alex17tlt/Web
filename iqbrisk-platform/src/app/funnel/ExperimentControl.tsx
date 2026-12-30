"use client";

import { useState, useTransition } from "react";
import { updateSplitExperiment } from "./actions";
import type { ExperimentStatus } from "@/lib/test-flows";

type Mode = "winner_a" | "running_50" | "winner_b";

export type ExperimentView = {
  id: string;
  status: ExperimentStatus;
  trafficB: number;
  labelA: string;
  labelB: string;
  updatedAt: string | null;
};

function currentModeOf(status: ExperimentStatus, trafficB: number): Mode | null {
  if (status === "winner_a") return "winner_a";
  if (status === "winner_b") return "winner_b";
  if (trafficB === 50) return "running_50";
  return null;
}

function formatUtcPlus3(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const shifted = new Date(date.getTime() + 3 * 60 * 60 * 1000);
  const dd = String(shifted.getUTCDate()).padStart(2, "0");
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const min = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${dd}.${mm} ${hh}:${min} UTC+3`;
}

export function ExperimentControl({
  experiment,
  ariaLabel = "Управление сплит-тестом /test",
}: {
  experiment: ExperimentView;
  ariaLabel?: string;
}) {
  const [state, setState] = useState(experiment);
  const [confirmMode, setConfirmMode] = useState<Mode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeMode = currentModeOf(state.status, state.trafficB);
  const updatedLabel = state.updatedAt ? formatUtcPlus3(state.updatedAt) : null;

  const statusText =
    state.status === "winner_a"
      ? `Завершён: 100% → ${state.labelA}`
      : state.status === "winner_b"
        ? `Завершён: 100% → ${state.labelB}`
        : `Идёт сплит: ${100 - state.trafficB}% A / ${state.trafficB}% B`;

  const confirmText =
    confirmMode === "winner_a"
      ? `Переключить 100% нового трафика на ${state.labelA}?`
      : confirmMode === "winner_b"
        ? `Переключить 100% нового трафика на ${state.labelB}?`
        : "Вернуть распределение нового трафика 50% / 50%?";

  const options: { mode: Mode; label: string; activeClass: string }[] = [
    { mode: "winner_a", label: "A победил", activeClass: "bg-brand text-white shadow-sm" },
    { mode: "running_50", label: "50 / 50", activeClass: "bg-surface text-ink shadow-sm" },
    { mode: "winner_b", label: "B победил", activeClass: "bg-emerald-600 text-white shadow-sm" },
  ];

  function handleSelect(mode: Mode) {
    setError(null);
    setSavedMessage(null);
    if (mode === activeMode) {
      setConfirmMode(null);
      return;
    }
    setConfirmMode(mode);
  }

  function handleConfirm() {
    if (!confirmMode) return;
    const mode = confirmMode;
    setError(null);
    setSavedMessage(null);
    startTransition(async () => {
      try {
        const res = await updateSplitExperiment({ id: state.id, mode });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setState((prev) => ({
          ...prev,
          status: res.state.status,
          trafficB: res.state.trafficB,
          updatedAt: res.state.updatedAt,
        }));
        setConfirmMode(null);
        setSavedMessage("Сохранено — новые визиты уже идут по новому правилу.");
      } catch {
        setError("Не удалось сохранить. Попробуйте ещё раз.");
      }
    });
  }

  return (
    <div className="border-t border-line bg-surface-2/30 px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-bold ${
              state.status === "running"
                ? "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                : state.status === "winner_b"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-brand/15 text-brand"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                state.status === "running"
                  ? "bg-purple-500"
                  : state.status === "winner_b"
                    ? "bg-emerald-500"
                    : "bg-brand"
              }`}
              aria-hidden
            />
            {statusText}
          </span>
          {updatedLabel && (
            <span className="text-muted">изм. {updatedLabel}</span>
          )}
          <span className="hidden text-muted sm:inline">· </span>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1"
          role="group"
          aria-label={ariaLabel}
        >
          {options.map((opt) => {
            const isActive = activeMode === opt.mode;
            const isPendingPick = confirmMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                disabled={isPending}
                aria-pressed={isActive}
                onClick={() => handleSelect(opt.mode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition whitespace-nowrap disabled:opacity-50 ${
                  isActive
                    ? opt.activeClass
                    : isPendingPick
                      ? "bg-surface-3 text-ink ring-1 ring-purple-500/40"
                      : "text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {confirmMode && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-500/25 bg-surface px-3 py-2 text-xs">
          <span className="font-semibold text-ink">{confirmText}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirm}
              className="rounded-lg bg-purple-600 px-3 py-1 font-bold text-white transition hover:bg-purple-700 disabled:opacity-50"
            >
              {isPending ? "Сохранение…" : "Подтвердить"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setConfirmMode(null)}
              className="rounded-lg bg-surface-2 px-2.5 py-1 font-bold text-muted transition hover:text-ink disabled:opacity-50"
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs font-semibold text-rose-600" role="alert">
          {error}
        </p>
      )}
      {savedMessage && !confirmMode && !error && (
        <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300" role="status">
          {savedMessage}
        </p>
      )}
    </div>
  );
}
