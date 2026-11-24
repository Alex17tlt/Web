import Stripe from "stripe";
import { translatorFor } from "@/i18n/translator";
import { config } from "@/lib/config";
import type { Checkout } from "@/db/schema";
import type { PaymentProvider, VerifiedPayment } from "./index";

let client: Stripe | null = null;

export function stripe() {
  if (!config.stripe.secretKey) throw new Error("STRIPE_SECRET_KEY is missing");
  client ??= new Stripe(config.stripe.secretKey);
  return client;
}

export const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

// Field locations differ between Stripe API versions; read defensively.
type SubShape = {
  cancel_at_period_end?: boolean;
  cancel_at?: number | null;
  trial_end?: number | null;
  current_period_end?: number;
  items?: { data?: { current_period_end?: number }[] };
};

export function periodEnd(sub: Stripe.Subscription) {
  const s = sub as unknown as SubShape;
  const ts = s.items?.data?.[0]?.current_period_end ?? s.current_period_end ?? s.trial_end ?? Math.floor(Date.now() / 1000);
  return new Date(ts * 1000);
}

export type LocalStatus = "trialing" | "active" | "canceling" | "canceled" | "past_due";

export function localStatus(sub: Stripe.Subscription): LocalStatus | null {
  const s = sub as unknown as SubShape;
  switch (sub.status) {
    case "trialing":
      return s.cancel_at_period_end || s.cancel_at ? "canceling" : "trialing";
    case "active":
      return s.cancel_at_period_end || s.cancel_at ? "canceling" : "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "canceled";
    default:
      return null; // incomplete / paused: leave our row unchanged
  }
}

/** Shared subscription checkout: $39.99/month after the trial, plus the $0.99 charge today. */
function subscriptionSession(checkout: Checkout): Stripe.Checkout.SessionCreateParams {
  if (!config.stripe.priceMonthly || !config.stripe.priceTrial) throw new Error("STRIPE_PRICE_* env vars are missing");
  return {
    mode: "subscription",
    line_items: [
      { price: config.stripe.priceMonthly, quantity: 1 },
      { price: config.stripe.priceTrial, quantity: 1 },
    ],
    subscription_data: {
      trial_period_days: config.pricing.trialDays,
      metadata: { checkoutId: checkout.id },
    },
    client_reference_id: checkout.id,
    metadata: { checkoutId: checkout.id },
    customer_email: checkout.email,
    locale: checkout.locale as Stripe.Checkout.SessionCreateParams.Locale,
    adaptive_pricing: { enabled: false },
    ...(checkout.country ? { currency: checkout.currency.toLowerCase() } : {}),
    automatic_tax: { enabled: config.stripe.automaticTax },
  };
}

/** Quiz sheet: card and wallets confirm on the page. Upsell keeps the hosted page from createCheckout. */
export async function createElementsCheckout(checkout: Checkout, returnUrl: string) {
  if (!config.stripe.publishableKey) throw new Error("STRIPE_PUBLISHABLE_KEY is missing");
  const session = await stripe().checkout.sessions.create({
    ...subscriptionSession(checkout),
    ui_mode: "elements",
    return_url: returnUrl,
    allowed_payment_method_types: ["card"],
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return { clientSecret: session.client_secret, providerRef: session.id };
}

export const stripeProvider: PaymentProvider = {
  name: "stripe",

  async createCheckout({ checkout, successUrl, cancelUrl }) {
    if (checkout.kind === "report") {
      if (!config.stripe.priceReport) throw new Error("STRIPE_PRICE_REPORT is missing");
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: config.stripe.priceReport, quantity: 1 }],
        client_reference_id: checkout.id,
        metadata: { checkoutId: checkout.id, kind: "report" },
        payment_intent_data: { metadata: { checkoutId: checkout.id, kind: "report" } },
        customer_email: checkout.email,
        locale: checkout.locale as Stripe.Checkout.SessionCreateParams.Locale,
        adaptive_pricing: { enabled: false },
        currency: checkout.currency.toLowerCase(),
        automatic_tax: { enabled: config.stripe.automaticTax },
        success_url: successUrl,
        cancel_url: cancelUrl,
      });
      if (!session.url) throw new Error("Stripe returned no checkout URL");
      return { url: session.url, providerRef: session.id };
    }

    const { t } = await translatorFor(checkout.locale);
    const session = await stripe().checkout.sessions.create({
      ...subscriptionSession(checkout),
      custom_text: { submit: { message: t("billing.checkoutTerms", { days: config.pricing.trialDays }) } },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return { url: session.url, providerRef: session.id };
  },

  async verifyCheckout(checkout): Promise<VerifiedPayment> {
    if (!checkout.providerRef) return { paid: false };
    if (checkout.kind === "report") {
      const session = await stripe().checkout.sessions.retrieve(checkout.providerRef);
      const paid = session.status === "complete" && session.payment_status === "paid";
      if (!paid) return { paid: false };
      return {
        paid: true,
        customerId: idOf(session.customer),
        subscriptionId: null,
        paymentIntentId: idOf(session.payment_intent),
        status: "active",
        currentPeriodEnd: new Date(),
        amountCents: session.amount_total ?? undefined,
        currency: session.currency?.toUpperCase(),
      };
    }

    const session = await stripe().checkout.sessions.retrieve(checkout.providerRef, { expand: ["subscription"] });

    const paid =
      session.status === "complete" && (session.payment_status === "paid" || session.payment_status === "no_payment_required");
    const sub = session.subscription;
    if (!paid || !sub || typeof sub === "string") return { paid: false };

    return {
      paid: true,
      customerId: idOf(session.customer),
      subscriptionId: sub.id,
      status: sub.status === "active" ? "active" : "trialing",
      currentPeriodEnd: periodEnd(sub),
      amountCents: session.amount_total ?? undefined,
      currency: session.currency?.toUpperCase(),
    };
  },

  async cancelAtPeriodEnd(subscriptionId) {
    await stripe().subscriptions.update(subscriptionId, { cancel_at_period_end: true });
  },

  async applyRetentionOffer(subscriptionId, offer) {
    const couponId = `iqb-retention-${offer.percentOff}-${offer.months}`;
    try {
      await stripe().coupons.retrieve(couponId);
    } catch {
      await stripe().coupons.create({
        id: couponId,
        name: `Retention ${offer.percentOff}% x ${offer.months} mo`,
        percent_off: offer.percentOff,
        duration: "repeating",
        duration_in_months: offer.months,
      });
    }
    await stripe().subscriptions.update(subscriptionId, { discounts: [{ coupon: couponId }] });
  },

  async cardUpdateUrl(customerId, returnUrl) {
    const portal = await stripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
      flow_data: { type: "payment_method_update" },
    });
    return portal.url;
  },
};
