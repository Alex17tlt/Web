import { timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { config } from "@/lib/config";

export const FUNNEL_COOKIE = "iqb_funnel";

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
}

/** Local dev with no password set: the page is open. Production always asks. */
export function funnelOpenWithoutPassword() {
  return process.env.NODE_ENV !== "production" && !config.analyticsSecret;
}

export function analyticsSecretOk(given: string) {
  const expected = config.analyticsSecret;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function hasFunnelAccess() {
  if (funnelOpenWithoutPassword()) return true;
  const token = (await cookies()).get(FUNNEL_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.p === "funnel";
  } catch {
    return false;
  }
}

export async function grantFunnelAccess() {
  const token = await new SignJWT({ p: "funnel" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("funnel")
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
  (await cookies()).set(FUNNEL_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/funnel",
    maxAge: 60 * 60 * 24 * 30,
  });
}
