import { desc, eq, or, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { checkouts, reportPurchases, subscriptions, subscriptionRenewals, users } from "@/db/schema";
import type { Checkout } from "@/db/schema";
import { sendPaymentFailedEmail, sendRenewalReceiptEmail } from "@/lib/email";
import { funnelSessionOk, recordFunnelStep } from "@/lib/funnel";
import { fulfillCheckout } from "@/lib/fulfillment";
import { captureServerEvent } from "@/lib/posthog-server";
import { clearPaymentFailure, recordPaymentFailure } from "@/lib/payment-failures";
import { idOf, latestPaymentFailure, localStatus, payKindFromIntentError, periodEnd, stripe } from "./stripe";

export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object;
      const ref = s.client_reference_id ?? s.metadata?.checkoutId;
      if (ref) await fulfillCheckout(ref); // idempotent; the handoff redirect may have done it already
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
      return;
    case "charge.refunded": {
      const charge = event.data.object;
      if (await refundReportCharge(charge)) return; // the $9.99 report only; membership stays
      const wasRenewal = await refundRenewalCharge(charge);
      if (charge.refunded) {
        if (!wasRenewal) await refundTrialCharge(charge);
        await revokeCustomer(idOf(charge.customer)); // full refunds only
      }
      return;
    }
    case "charge.dispute.created": {
      const chargeId = idOf(event.data.object.charge);
      if (!chargeId) return;
      const charge = await stripe().charges.retrieve(chargeId);
      if (await refundReportCharge(charge, true)) return;
      const wasRenewal = await refundRenewalCharge(charge, true);
      if (!wasRenewal) await refundTrialCharge(charge, true);
      await revokeCustomer(idOf(charge.customer));
      return;
    }
    case "payment_intent.succeeded": {
      const pi = event.data.object;
      const checkoutId = pi.metadata?.checkoutId;
      if (pi.metadata?.kind === "report" && checkoutId) await fulfillCheckout(checkoutId);
      return;
    }
    case "invoice.paid": {
      const invoice = event.data.object;
      const checkoutId = invoice.metadata?.checkoutId;
      if (invoice.metadata?.kind === "report" && checkoutId) {
        await fulfillCheckout(checkoutId);
        return;
      }
      await onInvoice(invoice, "paid");
      return;
    }
    case "invoice.payment_failed":
      await onInvoice(event.data.object, "failed");
      return;
    case "payment_intent.payment_failed":
      await recordIntentFailure(event.data.object, "decline");
      return;
    case "payment_intent.requires_action":
      await recordIntentFailure(event.data.object, "3ds");
      return;
    case "setup_intent.setup_failed":
      await recordSetupIntentFailure(event.data.object, "decline");
      return;
    case "setup_intent.requires_action":
      await recordSetupIntentFailure(event.data.object, "3ds");
      return;
    case "checkout.session.expired": {
      const s = event.data.object;
      await recordExpiredSession(s.client_reference_id ?? s.metadata?.checkoutId ?? null);
      return;
    }
    default:
      return; // ignore everything else
  }
}

/** Resolves the quiz checkout behind a PaymentIntent. Subscription PIs carry no metadata, so fall back to the session. */
async function checkoutFromIntent(pi: Stripe.PaymentIntent): Promise<Checkout | null> {
  let id: string | null = pi.metadata?.checkoutId ?? null;
  if (!id) {
    try {
      const sessions = await stripe().checkout.sessions.list({ payment_intent: pi.id, limit: 1 });
      const ref: string | null = sessions.data[0]?.client_reference_id ?? sessions.data[0]?.metadata?.checkoutId ?? null;
      if (ref) id = ref;
    } catch (err) {
      console.warn("[stripe-webhook] session lookup for intent failed", pi.id, err);
    }
  }
  if (!id) return null;
  return db.select().from(checkouts).where(eq(checkouts.id, id)).get() ?? null;
}

/** Same sanitizer as the quiz client (reachDecline) so client and server write identical step names. */
const sanitizeCode = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 30);

/**
 * Server-side decline / 3DS telemetry on the quiz funnel.
 * Never throws: a funnel write failure must not trigger Stripe retries.
 */
async function recordIntentFailure(pi: Stripe.PaymentIntent, kind: "decline" | "3ds") {
  try {
    const checkout = await checkoutFromIntent(pi);
    if (!checkout?.funnelSessionId || !funnelSessionOk(checkout.funnelSessionId)) return;
    if (checkout.status === "fulfilled") return; // late duplicate: a later attempt succeeded

    if (kind === "3ds") {
      recordFunnelStep(checkout.funnelSessionId, "pay_3ds_required");
      return;
    }
    const lpe = pi.last_payment_error;
    recordFunnelStep(checkout.funnelSessionId, "pay_declined");
    const payKind = payKindFromIntentError(pi);
    if (payKind) recordFunnelStep(checkout.funnelSessionId, `pay_declined_${payKind}`);
    const code = sanitizeCode(String(lpe?.decline_code || lpe?.code || ""));
    if (code) recordFunnelStep(checkout.funnelSessionId, `dec_${code}`);
  } catch (err) {
    console.error("[stripe-webhook] funnel decline step failed", pi.id, err);
  }
}

/** Resolves the quiz checkout behind a SetupIntent (used by Elements subscription checkout). */
async function checkoutFromSetupIntent(si: Stripe.SetupIntent): Promise<Checkout | null> {
  let id: string | null = si.metadata?.checkoutId ?? null;
  if (!id && si.customer) {
    try {
      const custId = idOf(si.customer);
      if (custId) {
        const customer = await stripe().customers.retrieve(custId);
        if (!customer.deleted && customer.email) {
          const row = db
            .select()
            .from(checkouts)
            .where(eq(checkouts.email, customer.email))
            .orderBy(desc(checkouts.createdAt))
            .limit(1)
            .get();
          if (row) id = row.id;
        }
      }
    } catch (err) {
      console.warn("[stripe-webhook] customer lookup for setup intent failed", si.id, err);
    }
  }
  if (!id) return null;
  return db.select().from(checkouts).where(eq(checkouts.id, id)).get() ?? null;
}

async function recordSetupIntentFailure(si: Stripe.SetupIntent, kind: "decline" | "3ds") {
  try {
    const checkout = await checkoutFromSetupIntent(si);
    if (!checkout?.funnelSessionId || !funnelSessionOk(checkout.funnelSessionId)) return;
    if (checkout.status === "fulfilled") return;

    if (kind === "3ds") {
      recordFunnelStep(checkout.funnelSessionId, "pay_3ds_required");
      return;
    }
    const lse = si.last_setup_error;
    recordFunnelStep(checkout.funnelSessionId, "pay_declined");
    recordFunnelStep(checkout.funnelSessionId, "pay_declined_card");
    const code = sanitizeCode(String(lse?.decline_code || lse?.code || ""));
    if (code) recordFunnelStep(checkout.funnelSessionId, `dec_${code}`);
  } catch (err) {
    console.error("[stripe-webhook] funnel setup decline step failed", si.id, err);
  }
}

/** A checkout session that expired without ever being paid. Informational only: joins no pay-outcome bucket. */
async function recordExpiredSession(checkoutId: string | null) {
  if (!checkoutId) return;
  try {
    const checkout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
    if (!checkout?.funnelSessionId || checkout.status === "fulfilled") return;
    if (!funnelSessionOk(checkout.funnelSessionId)) return;
    recordFunnelStep(checkout.funnelSessionId, "checkout_expired");
  } catch (err) {
    console.error("[stripe-webhook] funnel expired step failed", checkoutId, err);
  }
}

/** Copies Stripe's current state onto our row. Always re-fetches: events can arrive out of order. */
async function syncSubscription(stripeSubId: string) {
  const local = db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, stripeSubId)).get();
  if (!local) return; // not fulfilled yet: fulfillment will store the fresh state itself

  const sub = await stripe().subscriptions.retrieve(stripeSubId);
  const status = localStatus(sub);
  if (!status) return;

  const ended = status === "canceling" || status === "canceled";
  db.update(subscriptions)
    .set({
      status,
      currentPeriodEnd: periodEnd(sub),
      canceledAt: ended ? (local.canceledAt ?? new Date()) : null,
    })
    .where(eq(subscriptions.id, local.id))
    .run();
  if (status !== "past_due") clearPaymentFailure(local.id); // recovered or ended: the old reason no longer applies
}

/** A report charge locks only the report. Returns true when this charge is that purchase. */
async function refundReportCharge(charge: Stripe.Charge, force = false) {
  const paymentId = idOf(charge.payment_intent);
  if (!paymentId) return false;
  const purchase = db.select().from(reportPurchases).where(eq(reportPurchases.providerPaymentId, paymentId)).get();
  if (!purchase) return false;
  if ((force || charge.refunded) && !purchase.refundedAt) {
    db.update(reportPurchases).set({ refundedAt: new Date() }).where(eq(reportPurchases.id, purchase.id)).run();
  }
  return true;
}

/** A renewal charge refund marks the renewal row as refunded. */
async function refundRenewalCharge(charge: Stripe.Charge, force = false) {
  const paymentId = idOf(charge.payment_intent);
  const invoiceId = idOf((charge as unknown as { invoice?: IdRef }).invoice ?? null);
  if (!paymentId && !invoiceId) return false;

  const conditions = [
    paymentId ? eq(subscriptionRenewals.providerPaymentId, paymentId) : null,
    invoiceId ? eq(subscriptionRenewals.providerInvoiceId, invoiceId) : null,
  ].filter((c): c is NonNullable<typeof c> => c !== null);

  if (conditions.length === 0) return false;

  const renewal = db
    .select()
    .from(subscriptionRenewals)
    .where(conditions.length === 1 ? conditions[0] : or(...conditions)!)
    .get();

  if (!renewal) return false;
  if ((force || charge.refunded) && !renewal.refundedAt) {
    db.update(subscriptionRenewals)
      .set({ refundedAt: new Date(), status: "refunded" })
      .where(eq(subscriptionRenewals.id, renewal.id))
      .run();
  }
  return true;
}

/** Marks the initial trial checkout as refunded on a full refund or dispute. Skips renewal invoices. */
async function refundTrialCharge(charge: Stripe.Charge, force = false) {
  if (!force && !charge.refunded) return false;
  const invoiceId = idOf((charge as unknown as { invoice?: IdRef }).invoice ?? null);
  let billingReason: string | null = null;
  let checkoutId: string | null = null;
  let subId: string | null = null;

  if (invoiceId) {
    try {
      const inv = (await stripe().invoices.retrieve(invoiceId)) as unknown as InvoiceShape & {
        metadata?: Record<string, string>;
      };
      billingReason = inv.billing_reason ?? null;
      if (billingReason === "subscription_cycle") return false; // renewal charge, never mark the trial refunded
      checkoutId = inv.metadata?.checkoutId ?? null;
      subId = idOf(inv.subscription ?? inv.parent?.subscription_details?.subscription ?? null);
    } catch (err) {
      console.warn("[stripe-webhook] invoice lookup for trial refund failed", invoiceId, err);
    }
  }

  let checkout: Checkout | undefined;
  if (checkoutId) {
    checkout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
  }
  if (!checkout && subId) {
    const localSub = db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, subId)).get();
    if (localSub?.checkoutId) {
      checkout = db.select().from(checkouts).where(eq(checkouts.id, localSub.checkoutId)).get();
    }
  }
  if (!checkout) {
    const customerId = idOf(charge.customer);
    if (!customerId) return false;
    const localSub = db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.providerCustomerId, customerId))
      .orderBy(desc(subscriptions.createdAt))
      .get();
    if (!localSub?.checkoutId) return false;
    const candidate = db.select().from(checkouts).where(eq(checkouts.id, localSub.checkoutId)).get();
    if (!candidate) return false;
    // Without confirmed billing_reason === "subscription_create", require exact amount match so an
    // untracked older renewal refund never falsely marks the $0.99 trial checkout as refunded.
    if (billingReason !== "subscription_create" && charge.amount !== candidate.amountCents) return false;
    checkout = candidate;
  }

  if (checkout.kind !== "subscription" || checkout.refundedAt) return false;
  db.update(checkouts).set({ refundedAt: new Date() }).where(eq(checkouts.id, checkout.id)).run();
  return true;
}

/** Full refund or chargeback: cancel now, end access, invalidate every session + email link. */
async function revokeCustomer(customerId: string | null) {
  if (!customerId) return;
  const local = db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.providerCustomerId, customerId))
    .orderBy(desc(subscriptions.createdAt))
    .get();
  if (!local) return;

  if (local.providerSubscriptionId && local.status !== "canceled") {
    try {
      await stripe().subscriptions.cancel(local.providerSubscriptionId);
    } catch (err) {
      console.warn("[stripe] cancel during revoke failed (maybe already canceled)", err);
    }
  }

  const now = new Date();
  db.transaction((tx) => {
    tx.update(subscriptions)
      .set({ status: "canceled", canceledAt: local.canceledAt ?? now, currentPeriodEnd: now })
      .where(eq(subscriptions.id, local.id))
      .run();
    tx.update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
      .where(eq(users.id, local.userId))
      .run();
  });
}

// Invoice field locations differ between API versions; read defensively.
type IdRef = string | { id: string } | null | undefined;
type InvoiceShape = {
  id: string;
  billing_reason?: string | null;
  amount_paid?: number;
  amount_due?: number;
  currency?: string;
  number?: string | null;
  hosted_invoice_url?: string | null;
  payment_intent?: IdRef;
  attempt_count?: number;
  status_transitions?: { paid_at?: number | null };
  subscription?: IdRef;
  parent?: { subscription_details?: { subscription?: IdRef } | null } | null;
};

async function onInvoice(invoice: Stripe.Invoice, kind: "paid" | "failed") {
  const inv = invoice as unknown as InvoiceShape;
  // Only monthly charges; the trial charge is covered by the welcome email at fulfillment
  if (inv.billing_reason !== "subscription_cycle") return;

  const subId = idOf(inv.subscription ?? inv.parent?.subscription_details?.subscription ?? null);
  if (!subId) return;
  await syncSubscription(subId); // status + next period end

  const local = db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, subId)).get();
  const user = local ? db.select().from(users).where(eq(users.id, local.userId)).get() : undefined;
  if (!local || !user) return;
  const currency = (inv.currency ?? local.currency ?? "usd").toUpperCase();

  if (kind === "paid" && inv.amount_paid) {
    const paidAt = new Date((inv.status_transitions?.paid_at ?? Math.floor(Date.now() / 1000)) * 1000);
    const paymentIntentId = idOf(inv.payment_intent ?? null);
    const checkout = local.checkoutId
      ? db.select({ country: checkouts.country }).from(checkouts).where(eq(checkouts.id, local.checkoutId)).get()
      : null;

    try {
      db.insert(subscriptionRenewals)
        .values({
          id: crypto.randomUUID(),
          subscriptionId: local.id,
          userId: user.id,
          checkoutId: local.checkoutId ?? null,
          provider: "stripe",
          providerInvoiceId: inv.id,
          providerPaymentId: paymentIntentId,
          amountCents: inv.amount_paid,
          currency,
          status: "paid",
          country: checkout?.country ?? null,
          paidAt,
        })
        .onConflictDoNothing()
        .run();
    } catch (err) {
      console.error("[stripe] recording renewal failed", inv.id, err);
    }

    try {
      await captureServerEvent({
        distinctId: user.id,
        event: "subscription_renewed",
        properties: {
          amount_cents: inv.amount_paid,
          currency,
          invoice_id: inv.id,
          subscription_id: local.id,
        },
      });
    } catch (err) {
      console.error("[stripe] renewal telemetry failed", inv.id, err);
    }
  }

  if (kind === "failed") {
    try {
      const reason = await latestPaymentFailure(local.providerCustomerId, idOf(inv.payment_intent ?? null));
      recordPaymentFailure(local.id, { ...reason, attempts: inv.attempt_count ?? null });
    } catch (err) {
      console.error("[stripe] storing payment failure reason failed", inv.id, err); // never fail the webhook over telemetry
    }
  }

  try {
    if (kind === "paid" && inv.amount_paid) {
      await sendRenewalReceiptEmail(user, {
        amountCents: inv.amount_paid,
        currency,
        paidAt: new Date((inv.status_transitions?.paid_at ?? Math.floor(Date.now() / 1000)) * 1000),
        number: inv.number ?? inv.id,
        url: inv.hosted_invoice_url ?? null,
        nextRenewal: local.currentPeriodEnd,
      });
    }
    if (kind === "failed" && (inv.attempt_count ?? 1) === 1) {
      await sendPaymentFailedEmail(user, { amountCents: inv.amount_due ?? 0, currency });
    }
  } catch (err) {
    console.error("[stripe] invoice email failed", inv.id, err); // don't fail the webhook: Stripe would resend → duplicate emails
  }
}
