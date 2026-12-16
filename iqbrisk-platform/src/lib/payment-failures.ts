import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";

export type PaymentFailure = {
  /** Stripe decline_code, else code. Null when Stripe gave none. */
  code: string | null;
  message: string | null;
  attempts: number | null;
};

const clip = (value: string | null | undefined, max: number) => (value ? value.slice(0, max) : null);

/** Remembers why the latest renewal failed. Called on every failed attempt, so it always holds the newest reason. */
export function recordPaymentFailure(subscriptionId: string, failure: PaymentFailure, at = new Date()) {
  db.update(subscriptions)
    .set({
      paymentFailedAt: at,
      paymentFailCode: clip(failure.code, 60),
      paymentFailMessage: clip(failure.message, 300),
      paymentFailAttempts: failure.attempts,
    })
    .where(eq(subscriptions.id, subscriptionId))
    .run();
}

/** The member paid or left past_due: the stored reason no longer describes anything. */
export function clearPaymentFailure(subscriptionId: string) {
  db.update(subscriptions)
    .set({ paymentFailedAt: null, paymentFailCode: null, paymentFailMessage: null, paymentFailAttempts: null })
    .where(eq(subscriptions.id, subscriptionId))
    .run();
}
