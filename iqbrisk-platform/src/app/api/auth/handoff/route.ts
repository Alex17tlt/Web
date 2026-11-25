import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { checkouts, users } from "@/db/schema";
import { attachSession } from "@/lib/auth/session";
import { appUrl, config } from "@/lib/config";
import { fulfillCheckout } from "@/lib/fulfillment";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The payment provider redirects here after a successful payment. */
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  if (!ref) return NextResponse.redirect(appUrl("/login"));

  // The provider may confirm the payment a few seconds after redirecting: retry briefly
  let result = await fulfillCheckout(ref);
  for (let i = 0; i < 5 && result.status === "unpaid"; i++) {
    await sleep(1500);
    result = await fulfillCheckout(ref);
  }
  if (result.status === "not_found") return NextResponse.redirect(appUrl("/login"));
  if (result.status === "unpaid") return NextResponse.redirect(appUrl("/login?pending=1"));

  const checkout = db.select().from(checkouts).where(eq(checkouts.id, ref)).get();
  const user = db.select().from(users).where(eq(users.id, result.userId)).get();
  const isFresh = !!checkout?.fulfilledAt && Date.now() - checkout.fulfilledAt.getTime() < config.auth.handoffWindowMs;
  if (!checkout || !user || !isFresh) return NextResponse.redirect(appUrl("/login"));

  const fbclid = req.nextUrl.searchParams.get("fbclid");
  const params = new URLSearchParams();
  params.set(checkout.kind === "report" ? "report" : "trial", checkout.id);
  if (fbclid && /^[A-Za-z0-9_-]{1,200}$/.test(fbclid)) params.set("fbclid", fbclid);
  const afterReport = req.nextUrl.searchParams.get("next") === "ready" ? `/ready?${params}` : `/dashboard?${params}`;
  const next = checkout.kind === "report" ? afterReport : `/upsell?${params}`;
  return attachSession(NextResponse.redirect(appUrl(next)), user);
}