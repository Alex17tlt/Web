export const LOCALES = [
  "en", "es", "pt", "fr", "de", "pl", "tr", "hu", "ro", "da", "no", "sv", "hr",
  "it", "bg", "el", "lv", "lt", "sk", "fi", "cs", "et", "ja",
] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** "de-DE" → "de", "nb-NO" → "no". Returns null for unsupported languages. */
export function normalizeLocale(input?: string | null): Locale | null {
  if (!input) return null;
  let base = input.trim().toLowerCase().split(/[-_]/)[0];
  if (base === "nb" || base === "nn") base = "no";
  return (LOCALES as readonly string[]).includes(base) ? (base as Locale) : null;
}

/** Best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header?: string | null): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag, q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const locale = normalizeLocale(tag);
    if (locale) return locale;
  }
  return null;
}
