import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { and, count, desc, eq, gt, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { loginCodes } from "@/db/schema";
import { config } from "@/lib/config";

/** Remembers which email is mid-login, so the code step knows who to check. */
export const LOGIN_EMAIL_COOKIE = "iqb_login_email";

/** Where to send the member after the code from the all-set screen. */
export const LOGIN_NEXT_COOKIE = "iqb_login_next";

const REPORT_ID = /^[A-Za-z0-9-]{1,80}$/;
const FBCLID = /^[A-Za-z0-9_-]{1,200}$/;

/** Only /dashboard, with a report id and fbclid when those values are safe. */
export function dashboardReturnPath(report?: string | null, fbclid?: string | null): string {
  const params = new URLSearchParams();
  if (report && REPORT_ID.test(report)) params.set("report", report);
  if (fbclid && FBCLID.test(fbclid)) params.set("fbclid", fbclid);
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

/** Rebuilds a stored return path. Anything that is not the dashboard is dropped. */
export function readDashboardReturn(value: string | undefined): string | null {
  if (!value || !value.startsWith("/dashboard") || value.includes("\\") || value.includes("//")) return null;
  let url: URL;
  try {
    url = new URL(value, "http://local");
  } catch {
    return null;
  }
  if (url.pathname !== "/dashboard") return null;
  return dashboardReturnPath(url.searchParams.get("report"), url.searchParams.get("fbclid"));
}

const HOUR_MS = 60 * 60 * 1000;

function hashCode(userId: string, code: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  return createHmac("sha256", secret).update(`login-code:${userId}:${code}`).digest();
}

/**
 * Creates a new 6-digit code and invalidates older ones.
 * Returns null when the account hit the hourly limit (caller then sends nothing).
 * Fully synchronous on purpose: better-sqlite3 can't interleave, so no race conditions.
 */
export function issueLoginCode(userId: string): string | null {
  const now = new Date();
  const recent = db
    .select({ n: count() })
    .from(loginCodes)
    .where(and(eq(loginCodes.userId, userId), gt(loginCodes.createdAt, new Date(now.getTime() - HOUR_MS))))
    .get();
  if ((recent?.n ?? 0) >= config.auth.loginCodeMaxPerHour) return null;

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");

  db.transaction((tx) => {
    // housekeeping: drop codes older than a day (all users)
    tx.delete(loginCodes).where(lt(loginCodes.createdAt, new Date(now.getTime() - 24 * HOUR_MS))).run();
    // only the newest code is valid
    tx.update(loginCodes)
      .set({ consumedAt: now })
      .where(and(eq(loginCodes.userId, userId), isNull(loginCodes.consumedAt)))
      .run();
    tx.insert(loginCodes)
      .values({
        id: randomUUID(),
        userId,
        codeHash: hashCode(userId, code).toString("hex"),
        expiresAt: new Date(now.getTime() + config.auth.loginCodeTtlMinutes * 60_000),
        createdAt: now,
      })
      .run();
  });

  return code;
}

/** True if the code is correct (and burns it). Wrong guesses count toward the attempt limit. */
export function consumeLoginCode(userId: string, input: string): boolean {
  const code = input.replace(/\D/g, ""); // accept "123 456" or "123-456"
  if (code.length !== 6) return false;

  const now = new Date();
  const row = db
    .select()
    .from(loginCodes)
    .where(and(eq(loginCodes.userId, userId), isNull(loginCodes.consumedAt), gt(loginCodes.expiresAt, now)))
    .orderBy(desc(loginCodes.createdAt))
    .limit(1)
    .get();
  if (!row) return false;

  if (timingSafeEqual(Buffer.from(row.codeHash, "hex"), hashCode(userId, code))) {
    db.update(loginCodes).set({ consumedAt: now }).where(eq(loginCodes.id, row.id)).run();
    return true;
  }

  const attempts = row.attempts + 1;
  db.update(loginCodes)
    .set(attempts >= config.auth.loginCodeMaxAttempts ? { attempts, consumedAt: now } : { attempts })
    .where(eq(loginCodes.id, row.id))
    .run();
  return false;
}