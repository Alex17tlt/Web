import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attachSession } from "@/lib/auth/session";
import { verifyToken } from "@/lib/auth/tokens";
import { appUrl, config } from "@/lib/config";

/** Login links from emails (30-day welcome link, 1-hour login link) land here. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const claims = token ? await verifyToken(token, "login") : null;
  const user = claims ? db.select().from(users).where(eq(users.id, claims.userId)).get() : undefined;

  if (!claims || !user || user.tokenVersion !== claims.tokenVersion) {
    return NextResponse.redirect(appUrl("/login?error=expired"));
  }
  // Email links may deep-link (e.g. /account/cancel); only paths on our own site are allowed
  const next = req.nextUrl.searchParams.get("next");
  let target = appUrl("/dashboard");
  if (next && next.startsWith("/") && !next.includes("\\")) {
    const url = new URL(next, config.appUrl);
    if (url.origin === new URL(config.appUrl).origin) target = url.toString();
  }
  return attachSession(NextResponse.redirect(target), user);
}