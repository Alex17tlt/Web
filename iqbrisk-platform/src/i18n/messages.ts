import type { Locale } from "./locales";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Messages = Record<string, any>;

/**
 * Loads and merges every translation file for a locale.
 * Each phase adds a folder under /messages; add one import line here when it does.
 * NOTE: the merge is shallow, so each folder must use its own top-level namespace.
 */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const files = await Promise.all([
    import(`../../messages/${locale}.json`),
    import(`../../messages/account/${locale}.json`),
    import(`../../messages/cancel/${locale}.json`),
    import(`../../messages/login-code/${locale}.json`),
    import(`../../messages/certificate/${locale}.json`),
    import(`../../messages/billing/${locale}.json`),
    import(`../../messages/report/${locale}.json`),
    import(`../../messages/library/${locale}.json`),
  ]);
  return Object.assign({}, ...files.map((f) => f.default));
}