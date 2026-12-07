import type { Locale } from "./locales";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Messages = Record<string, any>;

function deepMerge(target: Record<string, any>, source: Record<string, any>): Record<string, any> {
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      if (key in target && target[key] && typeof target[key] === "object" && !Array.isArray(target[key])) {
        output[key] = deepMerge(target[key], source[key]);
      } else {
        output[key] = source[key];
      }
    } else {
      output[key] = source[key];
    }
  }
  return output;
}

/**
 * Loads and merges every translation file for a locale.
 * If the locale is not English, English messages serve as fallback for any missing keys.
 */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const loadFiles = (loc: string) =>
    Promise.all([
      import(`../../messages/${loc}.json`),
      import(`../../messages/account/${loc}.json`),
      import(`../../messages/cancel/${loc}.json`),
      import(`../../messages/login-code/${loc}.json`),
      import(`../../messages/certificate/${loc}.json`),
      import(`../../messages/billing/${loc}.json`),
      import(`../../messages/report/${loc}.json`),
      import(`../../messages/library/${loc}.json`),
    ]);

  if (locale === "en") {
    const files = await loadFiles("en");
    return Object.assign({}, ...files.map((f) => f.default));
  }

  // Load English baseline for fallback + target locale
  const [enFiles, localeFiles] = await Promise.all([loadFiles("en"), loadFiles(locale)]);
  const enMerged = Object.assign({}, ...enFiles.map((f) => f.default));
  const localeMerged = Object.assign({}, ...localeFiles.map((f) => f.default));

  return deepMerge(enMerged, localeMerged);
}