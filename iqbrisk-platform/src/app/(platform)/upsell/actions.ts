"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { appUrl, config } from "@/lib/config";
import { fulfillCheckout } from "@/lib/fulfillment";
import { describePaymentError, getPaymentProvider, type SavedCharge } from "@/lib/payments";
import { getLatestAttempt, getLatestSubscription, getReportPurchase } from "@/lib/queries";

function reportErrorPath(err: unknown) {
  return `/upsell?error=${encodeURIComponent(describePaymentError(err).slice(0, 500))}`;
}

/** Charges the card saved on the $0.99 subscription. Hosted Checkout is only the fallback. */
export async function buyReport() {
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt || getReportPurchase(attempt.id)) redirect("/dashboard");

  const sub = getLatestSubscription(user.id);
  const provider = getPaymentProvider(sub?.provider);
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

  const handoff = appUrl(`/api/auth/handoff?ref=${checkout.id}`);
  let destination: string;
  try {
    destination = await placeReportCharge(checkout, provider, sub?.providerCustomerId ?? null, sub?.providerSubscriptionId ?? null, handoff);
  } catch (err) {
    console.error("[report-checkout]", err);
    redirect(reportErrorPath(err));
  }
  redirect(destination);
}

async function placeReportCharge(
  checkout: typeof checkouts.$inferSelect,
  provider: ReturnType<typeof getPaymentProvider>,
  customerId: string | null,
  subscriptionId: string | null,
  handoff: string,
) {
  if (customerId) {
    const charge = await provider.chargeSavedPaymentMethod({ checkout, customerId, subscriptionId, returnUrl: handoff });
    if (charge.status === "failed") return reportErrorPath(charge.message || "Payment failed");
    if (charge.status !== "unavailable") return finishSavedCharge(checkout, provider.name, charge, handoff);
  }

  const created = await provider.createCheckout({
    checkout,
    successUrl: handoff,
    cancelUrl: appUrl("/upsell"),
  });
  if (created.providerRef) db.update(checkouts).set({ providerRef: created.providerRef }).where(eq(checkouts.id, checkout.id)).run();
  return created.url;
}

async function finishSavedCharge(
  checkout: typeof checkouts.$inferSelect,
  providerName: string,
  charge: Exclude<SavedCharge, { status: "unavailable" | "failed" }>,
  handoff: string,
) {
  db.update(checkouts)
    .set({
      providerRef: charge.providerRef,
      ...(providerName === "fake" && charge.status === "paid" ? { status: "paid" as const } : {}),
    })
    .where(eq(checkouts.id, checkout.id))
    .run();

  if (charge.status === "paid") {
    try {
      await fulfillCheckout(checkout.id);
    } catch (err) {
      console.error("[report-checkout] fulfill failed", err);
    }
    return handoff;
  }
  if (charge.status === "action_required") return charge.url;
  return handoff;
}
