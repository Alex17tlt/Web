import { NextResponse, type NextRequest } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { devEntryOpen, ensureDevMember } from "@/lib/dev-entry";

/** Sign in as the local dev member and open the dashboard. No payment. */
export async function GET(req: NextRequest) {
  if (!devEntryOpen(req.nextUrl.searchParams.get("key"))) {
    return new NextResponse(null, { status: 404 });
  }
  const user = ensureDevMember();
  const target = new URL("/dashboard", req.nextUrl.origin);
  return attachSession(NextResponse.redirect(target), user);
}
