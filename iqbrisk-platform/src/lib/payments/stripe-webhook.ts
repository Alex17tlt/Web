import { desc, eq, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { subscriptions, users } from "@/db/schema";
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
      if (charge.refunded) await revokeCustomer(idOf(charge.customer)); // full refunds only
      return;
    }
    case "charge.dispute.created": {
      const chargeId = idOf(event.data.object.charge);
      if (!chargeId) return;
      const charge = await stripe().charges.retrieve(chargeId);
      await revokeCustomer(idOf(charge.customer));
      return;
    }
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
