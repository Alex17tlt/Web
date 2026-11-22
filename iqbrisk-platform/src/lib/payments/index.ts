import type { Checkout } from "@/db/schema";
import { config } from "@/lib/config";
import { fakeProvider } from "./fake";

export type VerifiedPayment =
  | { paid: false }
  | {
      paid: true;
      customerId: string | null;
      subscriptionId: string | null;
      status: "trialing" | "active";
      currentPeriodEnd: Date;
    };

export type RetentionOffer = { percentOff: number; months: number };

export interface PaymentProvider {
  name: string;
  createCheckout(input: { checkout: Checkout; successUrl: string; cancelUrl: string }): Promise<{ url: string; providerRef?: string }>;
  verifyCheckout(checkout: Checkout): Promise<VerifiedPayment>;
  cancelAtPeriodEnd(providerSubscriptionId: string): Promise<void>;
  applyRetentionOffer(providerSubscriptionId: string, offer: RetentionOffer): Promise<void>;
  // Added together with the real provider: parseWebhook(req: Request)
}

export function getPaymentProvider(): PaymentProvider {
  switch (config.paymentProvider) {
    case "fake":
      return fakeProvider;
    default:
      throw new Error(`Unknown PAYMENT_PROVIDER "${config.paymentProvider}"`);
  }
}
