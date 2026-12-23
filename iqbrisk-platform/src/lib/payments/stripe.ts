import Stripe from "stripe";
import { translatorFor } from "@/i18n/translator";
import { config, offerFor } from "@/lib/config";
import { majorAmount } from "@/lib/format";
import type { Checkout } from "@/db/schema";
import type { PayKind, PaymentProvider, PaymentSummary, SavedCharge, SavedChargeInput, VerifiedPayment } from "./index";

let client: Stripe | null = null;

export function stripe() {
  if (!config.stripe.secretKey) throw new Error("STRIPE_SECRET_KEY is missing");
  client ??= new Stripe(config.stripe.secretKey);
  return client;
}

/**
 * Why the latest charge on this customer failed, from the PaymentIntent's last_payment_error.
 * Tries the invoice's own intent first, then the customer's most recent failed one (newer API versions
 * no longer put payment_intent on the invoice). Never throws; returns nulls when Stripe has nothing.
 */
export async function latestPaymentFailure(customerId: string | null, paymentIntentId?: string | null) {
  const none = { code: null as string | null, message: null as string | null };
  try {
    const s = stripe();
    let pi: Stripe.PaymentIntent | null = paymentIntentId ? await s.paymentIntents.retrieve(paymentIntentId) : null;
    if (!pi?.last_payment_error && customerId) {
      const list = await s.paymentIntents.list({ customer: customerId, limit: 5 });
      pi = list.data.find((p) => p.status !== "succeeded" && p.last_payment_error) ?? null;
    }
    const err = pi?.last_payment_error;
    if (!err) return none;
    return { code: err.decline_code || err.code || null, message: err.message ?? null };
  } catch (err) {
    console.error("[stripe] could not read the payment failure reason", err);
    return none;
  }
}

export const idOf =(v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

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
      return s.cancel_at_period_end || s.cancel_at ? "canceling" : "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "canceled";
    default:
      return null; // incomplete / paused: leave our row unchanged
  }
}

/** Stripe Checkout rejects "no" and expects Norwegian Bokmål as "nb". */
const stripeLocale = (locale: string) =>
  (locale === "no" ? "nb" : locale) as Stripe.Checkout.SessionCreateParams.Locale;

/** Shared subscription checkout: monthly membership after the trial, plus the trial charge today. */
function subscriptionSession(checkout: Checkout): Stripe.Checkout.SessionCreateParams {
  const offer = offerFor(checkout.currency);
  if (!offer.priceMonthly || !offer.priceTrial) throw new Error(`STRIPE_PRICE_MONTHLY_${offer.currency} / STRIPE_PRICE_TRIAL_${offer.currency} is missing`);
  return {
    mode: "subscription",
    line_items: [
      { price: offer.priceMonthly, quantity: 1 },
      { price: offer.priceTrial, quantity: 1 },
    ],
    subscription_data: {
      trial_period_days: config.pricing.trialDays,
      metadata: { checkoutId: checkout.id },
    },
    client_reference_id: checkout.id,
    metadata: { checkoutId: checkout.id },
    customer_email: checkout.email,
    locale: stripeLocale(checkout.locale),
    adaptive_pricing: { enabled: false },
    currency: offer.currency.toLowerCase(),
    automatic_tax: { enabled: config.stripe.automaticTax },
  };
}

/** Quiz sheet: card and wallets confirm on the page. */
export async function createElementsCheckout(checkout: Checkout, returnUrl: string) {
  if (!config.stripe.publishableKey) throw new Error("STRIPE_PUBLISHABLE_KEY is missing");
  const session = await stripe().checkout.sessions.create({
    ...subscriptionSession(checkout),
    ui_mode: "elements",
    return_url: returnUrl,
    allowed_payment_method_types: ["card"],
    // Name collection is omitted: Stripe rejects the parameter when both individual and business are disabled. Phone stays off.
    phone_number_collection: { enabled: false },
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return { clientSecret: session.client_secret, providerRef: session.id };
}

const reportMetadata = (checkoutId: string) => ({ checkoutId, kind: "report" });

function cardWasDeclined(err: unknown) {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { type?: string; code?: string };
  return e.type === "StripeCardError" || e.code === "card_declined";
}

function paymentIntentFromError(err: unknown): Stripe.PaymentIntent | null {
  if (typeof err !== "object" || err === null) return null;
  const pi = (err as { payment_intent?: Stripe.PaymentIntent }).payment_intent;
  return pi && typeof pi === "object" && "id" in pi ? pi : null;
}

function fromIntent(pi: Stripe.PaymentIntent): SavedCharge {
  if (pi.status === "succeeded") {
    return {
      status: "paid",
      providerRef: pi.id,
      amountCents: pi.amount_received || pi.amount,
      currency: pi.currency.toUpperCase(),
    };
  }
  const url = pi.next_action?.redirect_to_url?.url;
  if ((pi.status === "requires_action" || pi.status === "requires_confirmation") && url) {
    return { status: "action_required", providerRef: pi.id, url };
  }
  if (pi.status === "processing") return { status: "processing", providerRef: pi.id };
  return { status: "failed", message: pi.last_payment_error?.message || undefined };
}

type InvoicePaymentShape = {
  payments?: { data?: { payment?: { payment_intent?: string | { id: string } | null } }[] };
};

function invoicePaymentIntentId(invoice: InvoicePaymentShape) {
  for (const row of invoice.payments?.data ?? []) {
    const id = idOf(row.payment?.payment_intent);
    if (id) return id;
  }
  return null;
}

/** Subscription default, then the customer's default, then the newest saved card. */
async function savedCardId(customerId: string, subscriptionId: string | null) {
  if (subscriptionId) {
    const sub = await stripe().subscriptions.retrieve(subscriptionId);
    const pm = idOf((sub as { default_payment_method?: string | { id: string } | null }).default_payment_method);
    if (pm) return pm;
  }
  const customer = await stripe().customers.retrieve(customerId);
  if (customer.deleted) return null;
  const fromSettings = idOf(customer.invoice_settings?.default_payment_method);
  if (fromSettings) return fromSettings;
  const list = await stripe().paymentMethods.list({ customer: customerId, type: "card", limit: 1 });
  return list.data[0]?.id ?? null;
}

async function voidOpenInvoice(invoiceId: string) {
  try {
    const invoice = await stripe().invoices.retrieve(invoiceId);
    if (invoice.status === "open") await stripe().invoices.voidInvoice(invoiceId);
  } catch (err) {
    console.warn("[stripe] void report invoice failed", err);
  }
}

function paidInvoice(invoice: Stripe.Invoice): SavedCharge {
  const piId = invoicePaymentIntentId(invoice);
  return {
    status: "paid",
    providerRef: piId ?? invoice.id,
    amountCents: invoice.amount_paid,
    currency: invoice.currency?.toUpperCase(),
  };
}

/** Same Price as hosted Checkout, so Stripe Tax still applies. The card is confirmed with our return URL. */
async function chargeTaxedInvoice(input: SavedChargeInput, paymentMethodId: string): Promise<SavedCharge> {
  const offer = offerFor(input.checkout.currency);
  if (!offer.priceReport) throw new Error(`STRIPE_PRICE_REPORT_${offer.currency} is missing`);
  const metadata = reportMetadata(input.checkout.id);
  const invoice = await stripe().invoices.create(
    {
      customer: input.customerId,
      collection_method: "charge_automatically",
      auto_advance: false,
      pending_invoice_items_behavior: "exclude",
      automatic_tax: { enabled: true },
      currency: offer.currency.toLowerCase(),
      metadata,
      payment_settings: { payment_method_types: ["card"] },
    },
    { idempotencyKey: `report_inv_${input.checkout.id}` },
  );

  try {
    await stripe().invoices.addLines(
      invoice.id,
      { lines: [{ pricing: { price: offer.priceReport }, quantity: 1 }] },
      { idempotencyKey: `report_lines_${input.checkout.id}` },
    );
    const finalized = await stripe().invoices.finalizeInvoice(
      invoice.id,
      { expand: ["payments.data.payment.payment_intent"] },
      { idempotencyKey: `report_fin_${input.checkout.id}` },
    );
    if (finalized.status === "paid") return paidInvoice(finalized);

    const piId = invoicePaymentIntentId(finalized);
    if (!piId) throw new Error("Stripe invoice has no payment intent");
    try {
      await stripe().paymentIntents.update(piId, { metadata });
    } catch (err) {
      console.warn("[stripe] could not tag report payment intent", err);
    }

    const existing = await stripe().paymentIntents.retrieve(piId);
    const ready = fromIntent(existing);
    if (ready.status !== "failed") return ready;

    const confirmed = await stripe().paymentIntents.confirm(
      piId,
      { payment_method: paymentMethodId, return_url: input.returnUrl, off_session: false },
      { idempotencyKey: `report_confirm_${input.checkout.id}` },
    );
    const result = fromIntent(confirmed);
    if (result.status === "failed") await voidOpenInvoice(invoice.id);
    return result;
  } catch (err) {
    const pi = paymentIntentFromError(err);
    if (pi) {
      const result = fromIntent(pi);
      if (result.status !== "failed") return result;
    }
    await voidOpenInvoice(invoice.id);
    throw err;
  }
}

async function chargeSavedCard(input: SavedChargeInput): Promise<SavedCharge> {
  const paymentMethodId = await savedCardId(input.customerId, input.subscriptionId);
  if (!paymentMethodId) return { status: "unavailable" };

  try {
    if (config.stripe.automaticTax) return await chargeTaxedInvoice(input, paymentMethodId);
    const pi = await stripe().paymentIntents.create(
      {
        amount: input.checkout.amountCents,
        currency: input.checkout.currency.toLowerCase(),
        customer: input.customerId,
        payment_method: paymentMethodId,
        confirm: true,
        off_session: false,
        return_url: input.returnUrl,
        description: "IQBrisk Brain Booster Pack",
        metadata: reportMetadata(input.checkout.id),
        allowed_payment_method_types: ["card"],
      },
      { idempotencyKey: `report_${input.checkout.id}` },
    );
    return fromIntent(pi);
  } catch (err) {
    const pi = paymentIntentFromError(err);
    if (pi) {
      const result = fromIntent(pi);
      if (result.status !== "failed") return result;
    }
    if (cardWasDeclined(err)) return { status: "failed", message: err instanceof Error ? err.message : undefined };
    throw err;
  }
}

async function verifyReportIntent(paymentIntentId: string): Promise<VerifiedPayment> {
  const pi = await stripe().paymentIntents.retrieve(paymentIntentId, { expand: ["payment_method"] });
  if (pi.status !== "succeeded") return { paid: false };
  const pm = pi.payment_method;
  const cardFunding = (typeof pm === "object" && pm !== null ? pm.card?.funding : null) ?? null;
  return {
    paid: true,
    customerId: idOf(pi.customer),
    subscriptionId: null,
    paymentIntentId: pi.id,
    status: "active",
    currentPeriodEnd: new Date(),
    amountCents: pi.amount_received || pi.amount,
    currency: pi.currency.toUpperCase(),
    cardFunding,
  };
}

async function verifyReportInvoice(invoiceId: string): Promise<VerifiedPayment> {
  const invoice = await stripe().invoices.retrieve(invoiceId, { expand: ["payments.data.payment.payment_intent"] });
  if (invoice.status !== "paid") return { paid: false };
  const piId = invoicePaymentIntentId(invoice);
  let cardFunding: string | null = null;
  if (piId) {
    try {
      const pi = await stripe().paymentIntents.retrieve(piId, { expand: ["payment_method"] });
      const pm = pi.payment_method;
      cardFunding = (typeof pm === "object" && pm !== null ? pm.card?.funding : null) ?? null;
    } catch {}
  }
  return {
    paid: true,
    customerId: idOf(invoice.customer),
    subscriptionId: null,
    paymentIntentId: piId,
    status: "active",
    currentPeriodEnd: new Date(),
    amountCents: invoice.amount_paid,
    currency: invoice.currency?.toUpperCase(),
    cardFunding,
  };
}

const CARD_BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

const STATEMENT_FALLBACK = "IQBRISK";

function fallbackSummary(checkout: Checkout): PaymentSummary {
  return { card: null, invoiceId: checkout.id.slice(0, 8).toUpperCase(), statementDescriptor: STATEMENT_FALLBACK };
}

function cardBrand(brand: string | null | undefined) {
  if (!brand) return "Card";
  return CARD_BRANDS[brand] ?? brand.charAt(0).toUpperCase() + brand.slice(1);
}

function labelCard(card: { brand?: string | null; last4?: string | null; wallet?: { type?: string | null } | null } | null | undefined) {
  if (!card || (!card.brand && !card.last4)) return null;
  const brand = cardBrand(card.brand);
  const labeled = card.last4 ? `${brand} •••• ${card.last4}` : brand;
  if (card.wallet?.type === "apple_pay") return card.last4 ? `Apple Pay · ${labeled}` : "Apple Pay";
  if (card.wallet?.type === "google_pay") return card.last4 ? `Google Pay · ${labeled}` : "Google Pay";
  return labeled;
}

function labelFromMethod(pm: Stripe.PaymentMethod | string | null | undefined) {
  if (!pm || typeof pm === "string" || !pm.card) return null;
  return labelCard(pm.card);
}

function labelFromCharge(charge: Stripe.Charge | string | null | undefined) {
  if (!charge || typeof charge === "string") return null;
  return labelCard(charge.payment_method_details?.card);
}

function descriptorOf(charge: Stripe.Charge | string | null | undefined) {
  if (!charge || typeof charge === "string") return null;
  return charge.calculated_statement_descriptor?.trim() || null;
}

async function cardLabel(pm: Stripe.PaymentMethod | string | null | undefined) {
  const direct = labelFromMethod(pm);
  if (direct) return direct;
  if (typeof pm !== "string") return null;
  const loaded = await stripe().paymentMethods.retrieve(pm);
  return labelFromMethod(loaded);
}

async function resolveInvoiceNumber(invoice: Stripe.Invoice | string | null | undefined, fallback: string) {
  if (!invoice) return fallback;
  const loaded = typeof invoice === "string" ? await stripe().invoices.retrieve(invoice) : invoice;
  return loaded.number || loaded.id || fallback;
}

async function summaryFromIntent(paymentIntentId: string, fallback: PaymentSummary): Promise<PaymentSummary> {
  const pi = await stripe().paymentIntents.retrieve(paymentIntentId, { expand: ["payment_method", "latest_charge"] });
  const charge = pi.latest_charge;
  const card = labelFromMethod(pi.payment_method) ?? labelFromCharge(charge) ?? (await cardLabel(typeof pi.payment_method === "string" ? pi.payment_method : null));
  const chargeInvoice = charge && typeof charge !== "string" ? (charge as { invoice?: string | Stripe.Invoice | null }).invoice : null;
  return {
    card: card ?? fallback.card,
    invoiceId: await resolveInvoiceNumber(chargeInvoice, fallback.invoiceId),
    statementDescriptor: descriptorOf(charge) ?? fallback.statementDescriptor,
  };
}

async function summaryFromInvoice(invoiceId: string, fallback: PaymentSummary): Promise<PaymentSummary> {
  const invoice = await stripe().invoices.retrieve(invoiceId, { expand: ["payments.data.payment.payment_intent"] });
  const piId = invoicePaymentIntentId(invoice);
  const fromIntent = piId ? await summaryFromIntent(piId, fallback) : fallback;
  return { ...fromIntent, invoiceId: invoice.number || invoice.id || fallback.invoiceId };
}

async function subscriptionSummary(checkout: Checkout): Promise<PaymentSummary> {
  const fallback = fallbackSummary(checkout);
  if (!checkout.providerRef) return fallback;
  const session = await stripe().checkout.sessions.retrieve(checkout.providerRef, {
    expand: ["invoice", "subscription.default_payment_method"],
  });
  const sub = session.subscription;
  const pm = sub && typeof sub !== "string" ? sub.default_payment_method : null;
  return {
    card: await cardLabel(pm),
    invoiceId: await resolveInvoiceNumber(session.invoice, fallback.invoiceId),
    statementDescriptor: fallback.statementDescriptor,
  };
}

async function reportSummary(checkout: Checkout): Promise<PaymentSummary> {
  const fallback = fallbackSummary(checkout);
  if (!checkout.providerRef) return fallback;
  const ref = checkout.providerRef;
  if (ref.startsWith("pi_")) return summaryFromIntent(ref, fallback);
  if (ref.startsWith("in_")) return summaryFromInvoice(ref, fallback);
  const session = await stripe().checkout.sessions.retrieve(ref, {
    expand: ["invoice", "payment_intent.payment_method", "payment_intent.latest_charge"],
  });
  const pi = session.payment_intent;
  if (pi && typeof pi !== "string") {
    const charge = pi.latest_charge;
    const card = labelFromMethod(pi.payment_method) ?? labelFromCharge(charge);
    return {
      card: card ?? (await cardLabel(typeof pi.payment_method === "string" ? pi.payment_method : null)) ?? fallback.card,
      invoiceId: await resolveInvoiceNumber(session.invoice, fallback.invoiceId),
      statementDescriptor: descriptorOf(charge) ?? fallback.statementDescriptor,
    };
  }
  const invoiceId = await resolveInvoiceNumber(session.invoice, fallback.invoiceId);
  if (typeof pi === "string") return summaryFromIntent(pi, { ...fallback, invoiceId });
  return { ...fallback, invoiceId };
}

type WalletCard = { brand?: string | null; last4?: string | null; wallet?: { type?: string | null } | null } | null | undefined;

function payKindFromCard(card: WalletCard): PayKind | null {
  if (!card) return null;
  const wallet = card.wallet?.type;
  if (wallet === "apple_pay") return "apple";
  if (wallet === "google_pay") return "google";
  if (wallet) return null;
  if (card.brand || card.last4) return "card";
  return null;
}

function payKindFromMethod(pm: Stripe.PaymentMethod | string | null | undefined): PayKind | null {
  if (!pm || typeof pm === "string" || !pm.card) return null;
  return payKindFromCard(pm.card);
}

function payKindFromCharge(charge: Stripe.Charge | string | null | undefined): PayKind | null {
  if (!charge || typeof charge === "string") return null;
  return payKindFromCard(charge.payment_method_details?.card);
}

/** Wallet/card kind from a failed intent's last_payment_error. Null when the method isn't a card shape. */
export function payKindFromIntentError(pi: Stripe.PaymentIntent): PayKind | null {
  return payKindFromMethod(pi.last_payment_error?.payment_method ?? null);
}

async function kindFromPaymentMethod(pm: Stripe.PaymentMethod | string | null | undefined): Promise<PayKind | null> {
  if (!pm) return null;
  if (typeof pm !== "string") return payKindFromMethod(pm);
  const loaded = await stripe().paymentMethods.retrieve(pm);
  return payKindFromMethod(loaded);
}

async function kindFromExpandedIntent(pi: Stripe.PaymentIntent): Promise<PayKind | null> {
  const direct = payKindFromMethod(pi.payment_method) ?? payKindFromCharge(pi.latest_charge);
  if (direct) return direct;
  return kindFromPaymentMethod(typeof pi.payment_method === "string" ? pi.payment_method : null);
}

async function kindFromIntent(paymentIntentId: string): Promise<PayKind | null> {
  const pi = await stripe().paymentIntents.retrieve(paymentIntentId, { expand: ["payment_method", "latest_charge"] });
  return kindFromExpandedIntent(pi);
}

async function kindFromSubscriptionSession(sessionId: string): Promise<PayKind | null> {
  const session = await stripe().checkout.sessions.retrieve(sessionId, {
    expand: ["subscription.default_payment_method", "payment_intent.payment_method", "payment_intent.latest_charge"],
  });
  const sub = session.subscription;
  const pm = sub && typeof sub !== "string" ? sub.default_payment_method : null;
  const fromSub = await kindFromPaymentMethod(pm);
  if (fromSub) return fromSub;
  const pi = session.payment_intent;
  if (typeof pi === "string") return kindFromIntent(pi);
  if (pi && typeof pi !== "string") return kindFromExpandedIntent(pi);
  return null;
}

async function kindFromReport(checkout: Checkout): Promise<PayKind | null> {
  const ref = checkout.providerRef;
  if (!ref) return null;
  if (ref.startsWith("pi_")) return kindFromIntent(ref);
  if (ref.startsWith("in_")) {
    const invoice = await stripe().invoices.retrieve(ref, { expand: ["payments.data.payment.payment_intent"] });
    const piId = invoicePaymentIntentId(invoice);
    return piId ? kindFromIntent(piId) : null;
  }
  const session = await stripe().checkout.sessions.retrieve(ref, {
    expand: ["payment_intent.payment_method", "payment_intent.latest_charge"],
  });
  const pi = session.payment_intent;
  if (typeof pi === "string") return kindFromIntent(pi);
  if (pi && typeof pi !== "string") return kindFromExpandedIntent(pi);
  return null;
}

async function fundingFromMethodOrSub(customerId: string | null, sub: Stripe.Subscription | null): Promise<string | null> {
  const pm = sub && typeof sub !== "string" ? sub.default_payment_method : null;
  if (pm && typeof pm !== "string" && pm.card?.funding) {
    return pm.card.funding;
  }
  const pmId = idOf(pm);
  if (pmId) {
    try {
      const loaded = await stripe().paymentMethods.retrieve(pmId);
      if (loaded.card?.funding) return loaded.card.funding;
    } catch {}
  }
  if (customerId) {
    try {
      const list = await stripe().paymentMethods.list({ customer: customerId, type: "card", limit: 1 });
      if (list.data[0]?.card?.funding) return list.data[0].card.funding;
    } catch {}
  }
  return null;
}

export const stripeProvider: PaymentProvider = {
  name: "stripe",

  async chargeSavedPaymentMethod(input) {
    return chargeSavedCard(input);
  },

  async createCheckout({ checkout, successUrl, cancelUrl }) {
    if (checkout.kind === "report") {
      const offer = offerFor(checkout.currency);
      if (!offer.priceReport) throw new Error(`STRIPE_PRICE_REPORT_${offer.currency} is missing`);
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: offer.priceReport, quantity: 1 }],
        client_reference_id: checkout.id,
        metadata: { checkoutId: checkout.id, kind: "report" },
        payment_intent_data: { metadata: { checkoutId: checkout.id, kind: "report" } },
        customer_email: checkout.email,
        locale: stripeLocale(checkout.locale),
        adaptive_pricing: { enabled: false },
        currency: offer.currency.toLowerCase(),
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
      if (checkout.providerRef.startsWith("pi_")) return verifyReportIntent(checkout.providerRef);
      if (checkout.providerRef.startsWith("in_")) return verifyReportInvoice(checkout.providerRef);
      const session = await stripe().checkout.sessions.retrieve(checkout.providerRef, {
        expand: ["payment_intent.payment_method"],
      });
      const paid = session.status === "complete" && session.payment_status === "paid";
      if (!paid) return { paid: false };
      const pi = session.payment_intent;
      const pm = typeof pi === "object" && pi !== null ? pi.payment_method : null;
      const cardFunding = (typeof pm === "object" && pm !== null ? pm.card?.funding : null) ?? null;
      return {
        paid: true,
        customerId: idOf(session.customer),
        subscriptionId: null,
        paymentIntentId: idOf(session.payment_intent),
        status: "active",
        currentPeriodEnd: new Date(),
        amountCents: session.amount_total ?? undefined,
        currency: session.currency?.toUpperCase(),
        cardFunding,
      };
    }

    const session = await stripe().checkout.sessions.retrieve(checkout.providerRef, {
      expand: ["subscription.default_payment_method"],
    });

    const paid =
      session.status === "complete" && (session.payment_status === "paid" || session.payment_status === "no_payment_required");
    const sub = session.subscription;
    if (!paid || !sub || typeof sub === "string") return { paid: false };

    const customerId = idOf(session.customer);
    const cardFunding = await fundingFromMethodOrSub(customerId, sub);

    return {
      paid: true,
      customerId,
      subscriptionId: sub.id,
      status: sub.status === "active" ? "active" : "trialing",
      currentPeriodEnd: periodEnd(sub),
      amountCents: session.amount_total ?? undefined,
      currency: session.currency?.toUpperCase(),
      cardFunding,
    };
  },

  async cancelAtPeriodEnd(subscriptionId) {
    await stripe().subscriptions.update(subscriptionId, { cancel_at_period_end: true });
  },

  async applyRetentionOffer(subscriptionId, offer) {
    const sub = await stripe().subscriptions.retrieve(subscriptionId);
    const monthly = sub.items.data.reduce<{ unitAmount: number; currency: string } | undefined>((best, item) => {
      const price = item.price;
      if (typeof price === "string" || price.recurring?.interval !== "month" || typeof price.unit_amount !== "number") return best;
      if (!best || price.unit_amount > best.unitAmount) return { unitAmount: price.unit_amount, currency: price.currency };
      return best;
    }, undefined);
    const currency = (monthly?.currency ?? sub.currency).toLowerCase();
    const unitAmount = monthly?.unitAmount ?? offerFor(currency).monthlyCents;
    const amountOff = unitAmount - offer.priceCents;
    if (amountOff <= 0) throw new Error(`Retention price is not below the monthly amount (${unitAmount})`);

    const couponId = `iqb-retain-${offer.priceCents}x${offer.months}-${amountOff}-${currency}`;
    try {
      await stripe().coupons.retrieve(couponId);
    } catch {
      await stripe().coupons.create({
        id: couponId,
        name: `Retention ${majorAmount(offer.priceCents, currency)}/mo x ${offer.months}`,
        amount_off: amountOff,
        currency,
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

  async paymentMethodKind(checkout) {
    try {
      if (!checkout.providerRef) return null;
      return checkout.kind === "report" ? await kindFromReport(checkout) : await kindFromSubscriptionSession(checkout.providerRef);
    } catch (err) {
      console.error("[stripe] payment method kind failed", err);
      return null;
    }
  },

  async paymentSummary(checkout) {
    try {
      return checkout.kind === "report" ? await reportSummary(checkout) : await subscriptionSummary(checkout);
    } catch (err) {
      console.error("[stripe] payment summary failed", err);
      return fallbackSummary(checkout);
    }
  },
};
