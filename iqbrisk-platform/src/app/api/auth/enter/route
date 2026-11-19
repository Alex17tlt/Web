import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attachSession } from "@/lib/auth/session";
import { verifyToken } from "@/lib/auth/tokens";
import { appUrl } from "@/lib/config";

/** Login links from emails (30-day welcome link, 1-hour login link) land here. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const claims = token ? await verifyToken(token, "login") : null;
  const user = claims ? db.select().from(users).where(eq(users.id, claims.userId)).get() : undefined;

  if (!claims || !user || user.tokenVersion !== claims.tokenVersion) {
    return NextResponse.redirect(appUrl("/login?error=expired"));
  }
  return attachSession(NextResponse.redirect(appUrl("/dashboard")), user);
}