import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, localeFromAcceptLanguage, normalizeLocale } from "./locales";
import { loadMessages } from "./messages";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const locale =
    normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value) ??
    localeFromAcceptLanguage(headerStore.get("accept-language")) ??
    DEFAULT_LOCALE;

  return { locale, timeZone: "UTC", messages: await loadMessages(locale) };
});
