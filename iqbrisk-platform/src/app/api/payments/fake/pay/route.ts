import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { appUrl, config } from "@/lib/config";
import { fulfillCheckout } from "@/lib/fulfillment";

/** Simulates "user paid + provider webhook arrived". Dev only. */
export async function POST(req: Request) {
  if (config.paymentProvider !== "fake") return new Response("Not found", { status: 404 });

  const form = await req.formData();
  const ref = String(form.get("ref") ?? "");
  db.update(checkouts)
    .set({ status: "paid" })
    .where(and(eq(checkouts.id, ref), eq(checkouts.status, "pending")))
    .run();
  await fulfillCheckout(ref);

  return NextResponse.redirect(appUrl(`/api/auth/handoff?ref=${encodeURIComponent(ref)}`), 303);
}