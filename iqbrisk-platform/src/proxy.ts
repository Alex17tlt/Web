import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LOCALE_COOKIE, normalizeLocale } from "@/i18n/locales";

/**
 * Strict language override for ad links: `?lang=pl` beats the saved cookie and the browser's
 * Accept-Language. Unsupported/invalid values are ignored, so normal detection still applies.
 * The choice is stored in the NEXT_LOCALE cookie so following pages stay in that language.
 */
export function proxy(request: NextRequest) {
  // Page navigations only: never interfere with server-action / form POSTs (e.g. the account language switch).
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  const locale = normalizeLocale(request.nextUrl.searchParams.get("lang"));
  if (!locale) return NextResponse.next();

  // Make the page rendered in THIS request see the override (src/i18n/request.ts reads the cookie).
  const cookieParts = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim())
    .filter((c) => c && !c.startsWith(`${LOCALE_COOKIE}=`));
  cookieParts.push(`${LOCALE_COOKIE}=${locale}`);
  const headers = new Headers(request.headers);
  headers.set("cookie", cookieParts.join("; "));

  const res = NextResponse.next({ request: { headers } });
  // Persist for later navigation without ?lang.
  res.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|quiz|test|favicon.ico|.*\\..*).*)"],
};
