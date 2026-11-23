import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { webhookEvents } from "@/db/schema";
import { config } from "@/lib/config";
import { stripe } from "@/lib/payments/stripe";
import { handleStripeEvent } from "@/lib/payments/stripe-webhook";

export async function POST(req: Request) {
  if (!config.stripe.webhookSecret) return new Response("Webhook secret not configured", { status: 500 });

  const body = await req.text(); // raw body: needed for the signature check
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", config.stripe.webhookSecret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  // Record first; skip if we already processed this exact event
  db.insert(webhookEvents).values({ id: event.id, provider: "stripe", type: event.type, payload: event }).onConflictDoNothing().run();
  const row = db.select({ processedAt: webhookEvents.processedAt }).from(webhookEvents).where(eq(webhookEvents.id, event.id)).get();
  if (row?.processedAt) return Response.json({ received: true, duplicate: true });

  try {
    await handleStripeEvent(event);
  } catch (err) {
    console.error("[stripe-webhook]", event.type, err);
    return new Response("Handler error", { status: 500 }); // Stripe will retry
  }

  db.update(webhookEvents).set({ processedAt: new Date() }).where(eq(webhookEvents.id, event.id)).run();
  return Response.json({ received: true });
}
