import type { Locale } from "./locales";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Messages = Record<string, any>;

/**
 * Loads and merges every translation file for a locale.
 * Each phase adds a folder under /messages; add one import line here when it does.
 */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const files = await Promise.all([
    import(`../../messages/${locale}.json`),
    import(`../../messages/account/${locale}.json`),
    import(`../../messages/cancel/${locale}.json`),
  ]);
  return Object.assign({}, ...files.map((f) => f.default));
}
