import { createTranslator } from "next-intl";
import { DEFAULT_LOCALE, normalizeLocale } from "./locales";
import { loadMessages } from "./messages";

/** Translator for a specific locale (e.g. the user's saved language), outside the request's locale. */
export async function translatorFor(input?: string | null) {
  const locale = normalizeLocale(input) ?? DEFAULT_LOCALE;
  const t = createTranslator({ locale, messages: await loadMessages(locale) });
  return { locale, t };
}