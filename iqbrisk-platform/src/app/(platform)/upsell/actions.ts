"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { appUrl, config } from "@/lib/config";
import { getPaymentProvider } from "@/lib/payments";
import { getLatestAttempt, getLatestSubscription, getReportPurchase } from "@/lib/queries";

/** Starts the one-time Stripe Checkout for the detailed report. */
export async function buyReport() {
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt || getReportPurchase(attempt.id)) redirect("/dashboard");

  const sub = getLatestSubscription(user.id);
  const provider = getPaymentProvider();
  const checkout = db
    .insert(checkouts)
    .values({
      id: crypto.randomUUID(),
      attemptId: attempt.id,
      email: user.email,
      locale: user.locale,
      provider: provider.name,
      kind: "report",
      amountCents: config.pricing.reportCents,
      currency: (sub?.currency ?? config.pricing.currency).toUpperCase(),
      userId: user.id,
      consentAt: new Date(),
    })
    .returning()
    .get();

  let url: string;
  try {
    const created = await provider.createCheckout({
      checkout,
      successUrl: appUrl(`/api/auth/handoff?ref=${checkout.id}`),
      cancelUrl: appUrl("/upsell"),
    });
    if (created.providerRef) db.update(checkouts).set({ providerRef: created.providerRef }).where(eq(checkouts.id, checkout.id)).run();
    url = created.url;
  } catch (err) {
    console.error("[report-checkout]", err);
    redirect("/upsell?error=1");
  }
  redirect(url);
}
