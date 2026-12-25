import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { checkouts, quizAttempts, users } from "@/db/schema";
import { DEFAULT_LOCALE, localeFromAcceptLanguage, normalizeLocale } from "@/i18n/locales";
import { appUrl, config, offerFor, quizCancelUrl } from "@/lib/config";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { countryFrom, currencyFor } from "@/lib/geo";
import { describePaymentError, getPaymentProvider } from "@/lib/payments";
import { createElementsCheckout } from "@/lib/payments/stripe";
import { captureServerEvent } from "@/lib/posthog-server";
import { funnelSessionOk } from "@/lib/funnel";
import { activeMember, getLatestSubscription, hasAccess } from "@/lib/queries";
import { UtmSchema, cleanUtm, utmEventProps } from "@/lib/utm";

const Body = z.object({
  attemptId: z.string().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
  withdrawalConsent: z.boolean().optional(),
  locale: z.string().max(35).optional(),
  fbclid: z.string().max(500).optional(),
  devBypass: z.string().max(200).optional(),
  sessionId: z.string().max(80).optional(),
  utm: UtmSchema,
});

/** True only when DEV_CHECKOUT_SECRET is set and the quiz sent that exact value. */
function devBypassOk(given: string) {
  const secret = config.devCheckoutSecret;
  if (!secret || !given) return false;
  const a = createHash("sha256").update(secret).digest();
  const b = createHash("sha256").update(given).digest();
  return timingSafeEqual(a, b);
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
  const sessionId = parsed.data.sessionId?.trim() ?? "";
  const funnelSessionId = funnelSessionOk(sessionId) ? sessionId : null;
  const devBypass = parsed.data.devBypass?.trim() ?? "";
  const attempt = db
    .select({ id: quizAttempts.id, userId: quizAttempts.userId, utm: quizAttempts.utm })
    .from(quizAttempts)
    .where(eq(quizAttempts.id, attemptId))
    .get();
  if (!attempt) return jsonError(req, 404, "attempt_not_found", "Unknown attemptId.");
  const checkoutUtm = cleanUtm(parsed.data.utm) ?? cleanUtm(attempt.utm);

  // Never start a second subscription: attempt already paid for, or email already a member.
  // The quiz just follows checkoutUrl, so we send them to sign in instead of the payment page.
  if (attempt.userId || activeMember(email)) {
    const params = new URLSearchParams({ existing: "1" });
    const registered = registeredLoginEmail(attempt.userId, email);
    if (registered) params.set("email", registered);
    return jsonResponse(req, { checkoutUrl: appUrl(`/login?${params}`) });
  }

  const country = countryFrom(req.headers);
  const currency = currencyFor(country);
  const trialMinor = offerFor(currency).trialCents;
  const now = new Date();
  const checkoutLocale = normalizeLocale(locale) ?? localeFromAcceptLanguage(req.headers.get("accept-language")) ?? DEFAULT_LOCALE;

  // Dev-only: the quiz sends this from ?bypass=. A wrong or unset secret never starts Stripe.
  if (devBypass) {
    if (!devBypassOk(devBypass)) return jsonError(req, 403, "dev_checkout_unavailable", "Dev checkout is not available.");
    const id = crypto.randomUUID();
    db.insert(checkouts)
      .values({
        id,
        attemptId,
        email,
        locale: checkoutLocale,
        provider: "fake",
        providerRef: `fake_${id}`,
        status: "paid",
        amountCents: trialMinor,
        currency,
        country,
        consentAt: now,
        withdrawalWaiverAt: withdrawalConsent ? now : null,
        funnelSessionId,
        utm: checkoutUtm,
      })
      .run();
    await captureServerEvent({
      request: req,
      event: "checkout_started",
      properties: { payment_provider: "fake", currency, amount_cents: trialMinor, ...utmEventProps(checkoutUtm) },
    });
    const fbParam = parsed.data.fbclid && /^[A-Za-z0-9_-]{1,500}$/.test(parsed.data.fbclid) ? `&fbclid=${encodeURIComponent(parsed.data.fbclid)}` : "";
    return jsonResponse(req, { checkoutUrl: appUrl(`/api/auth/handoff?ref=${id}${fbParam}`) });
  }

  const provider = getPaymentProvider();
  const checkout = db
    .insert(checkouts)
    .values({
      id: crypto.randomUUID(),
      attemptId,
      email,
      locale: checkoutLocale,
      provider: provider.name,
      amountCents: trialMinor,
      currency,
      country,
      consentAt: now,
      withdrawalWaiverAt: withdrawalConsent ? now : null,
      funnelSessionId,
      utm: checkoutUtm,
    })
    .returning()
    .get();

  await captureServerEvent({
    request: req,
    event: "checkout_started",
    properties: { payment_provider: provider.name, currency, amount_cents: trialMinor, ...utmEventProps(checkoutUtm) },
  });

  const fbParam = parsed.data.fbclid && /^[A-Za-z0-9_-]{1,500}$/.test(parsed.data.fbclid) ? `&fbclid=${encodeURIComponent(parsed.data.fbclid)}` : "";
  const handoffUrl = appUrl(`/api/auth/handoff?ref=${checkout.id}${fbParam}`);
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