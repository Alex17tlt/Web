import { NextResponse, type NextRequest } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";
import { devEntryOpen, ensureDevMember } from "@/lib/dev-entry";

/** Sign in as the local dev member and open the dashboard. No payment. */
export async function GET(req: NextRequest) {
  if (!devEntryOpen(req.nextUrl.searchParams.get("key"))) {
    return new NextResponse(null, { status: 404 });
  }
  const user = ensureDevMember();
  return attachSession(NextResponse.redirect(appUrl("/dashboard")), user);
}
