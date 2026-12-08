"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { dashboardReturnPath, issueLoginCode, LOGIN_EMAIL_COOKIE, LOGIN_NEXT_COOKIE } from "@/lib/auth/login-codes";
import { ACCOUNT_COOKIE, accountCookieOptions, requireMember, SESSION_COOKIE } from "@/lib/auth/session";
import { appUrl, offerFor } from "@/lib/config";
import { sendLoginEmail } from "@/lib/email";
import { fulfillCheckout } from "@/lib/fulfillment";
import { recordFunnelStep } from "@/lib/funnel";
import { describePaymentError, getPaymentProvider, type SavedCharge } from "@/lib/payments";
import { getFunnelSessionForUser, getLatestAttempt, getLatestSubscription, getPaidCheckout, getReportPurchase } from "@/lib/queries";

const SAFE_ID = /^[A-Za-z0-9-]{1,80}$/;

/** A failed analytics write must not change where the declined charge sends the member. */
function recordUpsellDeclined(sessionId: string | null) {
  if (!sessionId) return;
  try {
    recordFunnelStep(sessionId, "upsell_declined");
  } catch (err) {
    console.error("[report-checkout] funnel step failed", err);
  }
}

function reportErrorPath(err: unknown, trial = "", dashboard = false) {
  if (dashboard) return "/dashboard?error=1";
  const q = new URLSearchParams();
  q.set("error", describePaymentError(err).slice(0, 500));
  if (trial) q.set("trial", trial);
  return `/upsell?${q}`;
}

/** Charges the card saved on the $0.99 subscription. Hosted Checkout is only the fallback. */
export async function buyReport(formData: FormData) {
  const funnel = formData.get("funnel") === "1";
  const dashboard = formData.get("from") === "dashboard";
  const trialRaw = formData.get("trial");
  const trial = funnel && typeof trialRaw === "string" && SAFE_ID.test(trialRaw) ? trialRaw : "";
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt) redirect("/dashboard");
  if (getReportPurchase(attempt.id)) redirect(dashboard ? "/dashboard" : "/ready");

  const sub = getLatestSubscription(user.id);
  const provider = getPaymentProvider(sub?.provider);
  const currency = (sub?.currency ?? "USD").toUpperCase();
  const paidTrial = trial ? getPaidCheckout(trial, user.id, "subscription") : undefined;
  const checkout = db
    .insert(checkouts)
    .values({
      id: crypto.randomUUID(),
      attemptId: attempt.id,
      email: user.email,
      locale: user.locale,
      provider: provider.name,
      kind: "report",
      amountCents: offerFor(currency).reportCents,
      currency,
      userId: user.id,
      consentAt: new Date(),
      funnelSessionId: paidTrial?.funnelSessionId ?? getFunnelSessionForUser(user.id),
    })
    .returning()
    .get();

  const handoff = appUrl(`/api/auth/handoff?ref=${checkout.id}${dashboard ? "&next=dashboard" : ""}`);
  let destination: string;
  try {
    destination = await placeReportCharge(
      checkout,
      provider,
      sub?.providerCustomerId ?? null,
      sub?.providerSubscriptionId ?? null,
      handoff,
      trial,
      dashboard,
    );
  } catch (err) {
    console.error("[report-checkout]", err);
    redirect(reportErrorPath(err, trial, dashboard));
  }
  redirect(destination);
}

async function placeReportCharge(
  checkout: typeof checkouts.$inferSelect,
  provider: ReturnType<typeof getPaymentProvider>,
  customerId: string | null,
  subscriptionId: string | null,
  handoff: string,
  trial: string,
  dashboard: boolean,
) {
  if (customerId) {
    const charge = await provider.chargeSavedPaymentMethod({ checkout, customerId, subscriptionId, returnUrl: handoff });
    if (charge.status === "failed") {
      recordUpsellDeclined(checkout.funnelSessionId);
      return reportErrorPath(charge.message || "Payment failed", trial, dashboard);
    }
    if (charge.status !== "unavailable") return finishSavedCharge(checkout, provider.name, charge, handoff, dashboard);
  }

  const created = await provider.createCheckout({
    checkout,
    successUrl: handoff,
    cancelUrl: appUrl(dashboard ? "/dashboard" : trial ? `/upsell?trial=${encodeURIComponent(trial)}` : "/upsell"),
  });
  if (created.providerRef) db.update(checkouts).set({ providerRef: created.providerRef }).where(eq(checkouts.id, checkout.id)).run();
  return created.url;
}

async function finishSavedCharge(
  checkout: typeof checkouts.$inferSelect,
  providerName: string,
  charge: Exclude<SavedCharge, { status: "unavailable" | "failed" }>,
  handoff: string,
  dashboard: boolean,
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
    // Relative page redirect. An absolute hop through the handoff route makes Next
    // re-render /upsell, and that page sends an existing purchase to the dashboard.
    return `${dashboard ? "/dashboard" : "/ready"}?report=${encodeURIComponent(checkout.id)}`;
  }
  if (charge.status === "action_required") return charge.url;
  return handoff;
}

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60,
};

/** Proceed to login flow from failed upsell: email sign-in code, clear payment session, redirect to /login. */
export async function continueToLogin(fbclid?: string) {
  const { user } = await requireMember();
  const next = dashboardReturnPath(undefined, fbclid);

  const code = issueLoginCode(user.id);
  if (code) {
    try {
      await sendLoginEmail(user, code, next);
    } catch (err) {
      console.error("[upsell] login email failed", err);
    }
  }

  const store = await cookies();
  store.set(LOGIN_EMAIL_COOKIE, user.email, cookieBase);
  store.set(LOGIN_NEXT_COOKIE, next, cookieBase);
  store.set(ACCOUNT_COOKIE, "1", accountCookieOptions());
  store.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
  redirect("/login?sent=1");
}

