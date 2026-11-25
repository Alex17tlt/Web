import { desc, eq, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { reportPurchases, subscriptions, users } from "@/db/schema";
import { sendPaymentFailedEmail, sendRenewalReceiptEmail } from "@/lib/email";
import { fulfillCheckout } from "@/lib/fulfillment";
import { idOf, localStatus, periodEnd, stripe } from "./stripe";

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
      if (charge.refunded) await revokeCustomer(idOf(charge.customer)); // full refunds only
      return;
    }
    case "charge.dispute.created": {
      const chargeId = idOf(event.data.object.charge);
      if (!chargeId) return;
      const charge = await stripe().charges.retrieve(chargeId);
      if (await refundReportCharge(charge, true)) return;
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
    default:
      return; // ignore everything else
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
  attempt_count?: number;
  status_transitions?: { paid_at?: number | null };
  subscription?: IdRef;
  parent?: { subscription_details?: { subscription?: IdRef } | null } | null;
};

async function onInvoice(invoice: Stripe.Invoice, kind: "paid" | "failed") {
  const inv = invoice as unknown as InvoiceShape;
  // Only monthly charges; the first $0.99 invoice is covered by our receipt at fulfillment
  if (inv.billing_reason !== "subscription_cycle") return;

  const subId = idOf(inv.subscription ?? inv.parent?.subscription_details?.subscription ?? null);
  if (!subId) return;
  await syncSubscription(subId); // status + next period end

  const local = db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, subId)).get();
  const user = local ? db.select().from(users).where(eq(users.id, local.userId)).get() : undefined;
  if (!local || !user) return;
  const currency = (inv.currency ?? local.currency ?? "usd").toUpperCase();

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
