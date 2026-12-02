export type Theme = "light" | "dark" | "system";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    const val = localStorage.getItem("iqb_theme");
    if (val === "light" || val === "dark") return val;
  } catch {
    /* ignore */
  }
  return "system";
}

export function setStoredTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  try {
    if (theme === "system") {
      localStorage.removeItem("iqb_theme");
      document.cookie = "iqb_theme=;path=/;max-age=0";
      const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", isSystemDark);
    } else {
      localStorage.setItem("iqb_theme", theme);
      document.cookie = `iqb_theme=${theme};path=/;max-age=31536000;SameSite=Lax`;
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
  } catch {
    /* ignore */
  }
}
