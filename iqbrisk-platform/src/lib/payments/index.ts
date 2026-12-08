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
      /** Card funding type: credit, debit, prepaid, unknown */
      cardFunding?: string | null;
    };

/** `priceCents` is what the member pays each month for `months`, then the regular price resumes. */
export type RetentionOffer = { priceCents: number; months: number };

/** How the customer paid. A typed card has no wallet. */
export type PayKind = "apple" | "google" | "card";

/** Card label, invoice number, and statement text for a receipt inside a customer email. */
export type PaymentSummary = {
  card: string | null;
  invoiceId: string;
  statementDescriptor: string;
};

/** Result of charging the card already saved on the customer. `unavailable` means there is no card to charge. */
export type SavedCharge =
  | { status: "paid"; providerRef: string; amountCents?: number; currency?: string }
  | { status: "action_required"; providerRef: string; url: string }
  | { status: "processing"; providerRef: string }
  | { status: "unavailable" }
  | { status: "failed"; message?: string };

export type SavedChargeInput = {
  checkout: Checkout;
  customerId: string;
  subscriptionId: string | null;
  returnUrl: string;
};

export interface PaymentProvider {
  name: string;
  createCheckout(input: { checkout: Checkout; successUrl: string; cancelUrl: string }): Promise<{ url: string; providerRef?: string }>;
  /** One-click charge of the card saved during the subscription checkout. */
  chargeSavedPaymentMethod(input: SavedChargeInput): Promise<SavedCharge>;
  verifyCheckout(checkout: Checkout): Promise<VerifiedPayment>;
  /** Wallet that paid this checkout. Null when the provider has nothing to read. Never throws. */
  paymentMethodKind(checkout: Checkout): Promise<PayKind | null>;
  /** Best-effort receipt details. Never throws; missing fields come back empty. */
  paymentSummary(checkout: Checkout): Promise<PaymentSummary>;
  cancelAtPeriodEnd(providerSubscriptionId: string): Promise<void>;
  applyRetentionOffer(providerSubscriptionId: string, offer: RetentionOffer): Promise<void>;
  /** Hosted page where the member updates their card. */
  cardUpdateUrl(providerCustomerId: string, returnUrl: string): Promise<string>;
}

/** Temporary checkout debugging: message, type, code, and param from a provider error. */
export function describePaymentError(err: unknown) {
  if (typeof err === "string" && err) return err;
  if (typeof err !== "object" || err === null) return "Could not start checkout.";
  const e = err as { message?: unknown; type?: unknown; code?: unknown; param?: unknown; decline_code?: unknown };
  const parts = [e.message, e.type, e.code, e.decline_code, e.param].filter((v): v is string => typeof v === "string" && v.length > 0);
  return parts.join(" | ") || "Could not start checkout.";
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
