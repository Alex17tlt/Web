import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { checkouts, quizAttempts, users } from "@/db/schema";
import { DEFAULT_LOCALE, localeFromAcceptLanguage, normalizeLocale } from "@/i18n/locales";
import { appUrl, config, quizCancelUrl } from "@/lib/config";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { countryFrom, currencyFor } from "@/lib/geo";
import { describePaymentError, getPaymentProvider } from "@/lib/payments";
import { createElementsCheckout } from "@/lib/payments/stripe";
import { getLatestSubscription, hasAccess } from "@/lib/queries";

const Body = z.object({
  attemptId: z.string().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
  withdrawalConsent: z.boolean().optional(),
  locale: z.string().max(35).optional(),
  fbclid: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/).optional(),
});

function activeMember(email: string) {
  const user = db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email)).get();
  const sub = user ? getLatestSubscription(user.id) : undefined;
  return user && sub && hasAccess(sub) ? user : null;
}

/** Account email to prefill on the sign-in screen. Prefer the address they just typed when it is a real account. */
function registeredLoginEmail(attemptUserId: string | null, typedEmail: string) {
  const typed = db.select({ email: users.email }).from(users).where(eq(users.email, typedEmail)).get();
  if (typed) return typed.email;
  if (!attemptUserId) return null;
  return db.select({ email: users.email }).from(users).where(eq(users.id, attemptUserId)).get()?.email ?? null;
}

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(req, 400, "invalid_body", "Invalid email or missing consent.");

  const { attemptId, email, locale, withdrawalConsent } = parsed.data;
  const attempt = db
    .select({ id: quizAttempts.id, userId: quizAttempts.userId })
    .from(quizAttempts)
    .where(eq(quizAttempts.id, attemptId))
    .get();
  if (!attempt) return jsonError(req, 404, "attempt_not_found", "Unknown attemptId.");

  // Never start a second subscription: attempt already paid for, or email already a member.
  // The quiz just follows checkoutUrl, so we send them to sign in instead of the payment page.
  if (attempt.userId || activeMember(email)) {
    const params = new URLSearchParams({ existing: "1" });
    const registered = registeredLoginEmail(attempt.userId, email);
    if (registered) params.set("email", registered);
    return jsonResponse(req, { checkoutUrl: appUrl(`/login?${params}`) });
  }

  const country = countryFrom(req.headers);
  const provider = getPaymentProvider();
  const now = new Date();
  const checkout = db
    .insert(checkouts)
    .values({
      id: crypto.randomUUID(),
      attemptId,
      email,
      locale: normalizeLocale(locale) ?? localeFromAcceptLanguage(req.headers.get("accept-language")) ?? DEFAULT_LOCALE,
      provider: provider.name,
      amountCents: config.pricing.trialCents,
      currency: currencyFor(country),
      country,
      consentAt: now,
      withdrawalWaiverAt: withdrawalConsent ? now : null,
    })
    .returning()
    .get();

  const handoffUrl = appUrl(`/api/auth/handoff?ref=${checkout.id}${parsed.data.fbclid ? `&fbclid=${parsed.data.fbclid}` : ""}`);
  try {
    if (provider.name === "stripe") {
      // Stripe replaces this token only when a bank page has to send the browser back.
      const returnUrl = `${handoffUrl}&session_id={CHECKOUT_SESSION_ID}`;
      const { clientSecret, providerRef } = await createElementsCheckout(checkout, returnUrl);
      if (providerRef) db.update(checkouts).set({ providerRef }).where(eq(checkouts.id, checkout.id)).run();
      return jsonResponse(req, { clientSecret, publishableKey: config.stripe.publishableKey, handoffUrl });
    }
    const { url, providerRef } = await provider.createCheckout({
      checkout,
      successUrl: handoffUrl,
      cancelUrl: quizCancelUrl(),
    });
    if (providerRef) db.update(checkouts).set({ providerRef }).where(eq(checkouts.id, checkout.id)).run();
    return jsonResponse(req, { checkoutUrl: url });
  } catch (err) {
    console.error("[checkout]", err);
    // 4xx so Cloudflare does not replace the body. A 502 here becomes "Failed to fetch" in the quiz.
    return jsonError(req, 422, "payment_unavailable", describePaymentError(err));
  }
}