import type { Checkout } from "@/db/schema";
import { config } from "@/lib/config";
import { fakeProvider } from "./fake";
import { stripeProvider } from "./stripe";

export type VerifiedPayment =
  | { paid: false }
  | {
      paid: true;
      customerId: string | null;
      subscriptionId: string | null;
      status: "trialing" | "active";
      currentPeriodEnd: Date;
      amountCents?: number; // what was actually charged (Stripe may pick EUR)
      currency?: string;
      /** Set for a one-time report payment. */
      paymentIntentId?: string | null;
    };

export type RetentionOffer = { percentOff: number; months: number };

export interface PaymentProvider {
  name: string;
  createCheckout(input: { checkout: Checkout; successUrl: string; cancelUrl: string }): Promise<{ url: string; providerRef?: string }>;
  verifyCheckout(checkout: Checkout): Promise<VerifiedPayment>;
  cancelAtPeriodEnd(providerSubscriptionId: string): Promise<void>;
  applyRetentionOffer(providerSubscriptionId: string, offer: RetentionOffer): Promise<void>;
  /** Hosted page where the member updates their card. */
  cardUpdateUrl(providerCustomerId: string, returnUrl: string): Promise<string>;
}

/** Pass the provider stored on a subscription/checkout; defaults to PAYMENT_PROVIDER for new checkouts. */
export function getPaymentProvider(name: string = config.paymentProvider): PaymentProvider {
  switch (name) {
    case "fake":
      return fakeProvider;
    case "stripe":
      return stripeProvider;
    default:
      throw new Error(`Unknown payment provider "${name}"`);
  }
}
