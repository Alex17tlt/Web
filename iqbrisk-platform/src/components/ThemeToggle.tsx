"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getStoredTheme, setStoredTheme } from "@/lib/theme";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    const frameId = requestAnimationFrame(() => {
      setTheme(isDark ? "dark" : "light");
    });

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (getStoredTheme() === "system") {
        setTheme(e.matches ? "dark" : "light");
      }
    };
    mql.addEventListener("change", handler);
    return () => {
      cancelAnimationFrame(frameId);
      mql.removeEventListener("change", handler);
    };
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setStoredTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className={`group relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:border-brand/40 hover:bg-surface-2 hover:text-ink active:scale-95 ${className}`}
    >
      <span className="sr-only">Toggle theme</span>
      <svg
        className={`h-4 w-4 transition-transform duration-300 ${
          isMounted && theme === "dark" ? "rotate-0 scale-100" : "-rotate-90 scale-0 absolute"
        }`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
      <svg
        className={`h-4 w-4 transition-transform duration-300 ${
          !isMounted || theme === "light" ? "rotate-0 scale-100" : "rotate-90 scale-0 absolute"
        }`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    </button>
  );
}
