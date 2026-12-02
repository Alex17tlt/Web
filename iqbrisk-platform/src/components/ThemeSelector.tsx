"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getStoredTheme, setStoredTheme, type Theme } from "@/lib/theme";

const emptySubscribe = () => () => {};

export function ThemeSelector({
  labels = { system: "System", light: "Light", dark: "Dark" },
}: {
  labels?: { system: string; light: string; dark: string };
}) {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [mode, setMode] = useState<Theme>("system");

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setMode(getStoredTheme());
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  function selectMode(next: Theme) {
    setMode(next);
    setStoredTheme(next);
  }

  const options: { id: Theme; label: string; icon: React.ReactNode }[] = [
    {
      id: "light",
      label: labels.light,
      icon: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="4" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ),
    },
    {
      id: "dark",
      label: labels.dark,
      icon: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      ),
    },
    {
      id: "system",
      label: labels.system,
      icon: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ),
    },
  ];

  if (!isMounted) {
    return (
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface-2 p-1.5 opacity-60">
        {options.map((opt) => (
          <div key={opt.id} className="flex items-center justify-center gap-2 py-2 text-xs font-bold text-muted">
            {opt.icon}
            <span>{opt.label}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface-2 p-1.5" role="radiogroup">
      {options.map((opt) => {
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => selectMode(opt.id)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all ${
              active
                ? "bg-surface text-brand shadow-soft"
                : "text-muted hover:text-ink"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
