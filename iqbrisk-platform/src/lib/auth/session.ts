import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { LOCALE_COOKIE } from "@/i18n/locales";
import { config } from "@/lib/config";
import { getLatestSubscription, hasAccess } from "@/lib/queries";
import { signToken, verifyToken } from "./tokens";

export const SESSION_COOKIE = "iqb_session";
export const ACCOUNT_COOKIE = "iqb_has_account";

export function sharedCookieDomain(): string | undefined {
  if (process.env.NODE_ENV !== "production") return undefined;
  try {
    const raw = config.siteUrl || config.appUrl;
    const hostname = new URL(raw).hostname;
    const parts = hostname.split(".");
    if (parts.length >= 2) {
      return `.${parts.slice(-2).join(".")}`;
    }
  } catch {}
  return undefined;
}

export function accountCookieOptions() {
  const domain = sharedCookieDomain();
  return {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    httpOnly: false,
    maxAge: 365 * 24 * 60 * 60,
    ...(domain ? { domain } : {}),
  };
}

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: config.auth.sessionMaxAgeSeconds,
};

function sessionToken(user: User) {
  return signToken(user.id, user.tokenVersion, "session", config.auth.sessionTtl);
}

/** Attach a session cookie + the user's language cookie to a redirect response (route handlers). */
export async function attachSession(res: NextResponse, user: User) {
  res.cookies.set(SESSION_COOKIE, await sessionToken(user), cookieBase);
  res.cookies.set(LOCALE_COOKIE, user.locale, { ...cookieBase, httpOnly: false });
  res.cookies.set(ACCOUNT_COOKIE, "1", accountCookieOptions());
  return res;
}

/** Same as attachSession, for server actions. */
export async function startSession(user: User) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await sessionToken(user), cookieBase);
  store.set(LOCALE_COOKIE, user.locale, { ...cookieBase, httpOnly: false });
  store.set(ACCOUNT_COOKIE, "1", accountCookieOptions());
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifyToken(token, "session");
  if (!claims) return null;
  const user = db.select().from(users).where(eq(users.id, claims.userId)).get();
  if (!user || user.tokenVersion !== claims.tokenVersion) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Logged in AND has an active/trialing/canceling-but-not-expired subscription. */
export async function requireMember() {
  const user = await requireUser();
  const subscription = getLatestSubscription(user.id);
  if (!subscription || !hasAccess(subscription)) redirect("/inactive");
  return { user, subscription };
}