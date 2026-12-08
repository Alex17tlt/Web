import { appUrl, config } from "@/lib/config";
import type { PaymentProvider } from "./index";

/** Development-only: shows a local fake checkout page instead of a real payment form. */
export const fakeProvider: PaymentProvider = {
  name: "fake",

  async createCheckout({ checkout }) {
    return { url: appUrl(`/fake-checkout?ref=${checkout.id}`), providerRef: `fake_${checkout.id}` };
  },

  async chargeSavedPaymentMethod({ checkout, customerId }) {
    if (!customerId) return { status: "unavailable" as const };
    return { status: "paid" as const, providerRef: `fake_pi_${checkout.id}` };
  },

  async verifyCheckout(checkout) {
    if (checkout.status === "pending") return { paid: false };
    const cardFunding = checkout.email.toLowerCase().includes("prepaid") ? "prepaid" : "credit";
    if (checkout.kind === "report") {
      return {
        paid: true as const,
        customerId: null,
        subscriptionId: null,
        paymentIntentId: `fake_pi_${checkout.id}`,
        status: "active" as const,
        currentPeriodEnd: new Date(),
        cardFunding,
      };
    }
    return {
      paid: true,
      customerId: `fake_cus_${checkout.id}`,
      subscriptionId: `fake_sub_${checkout.id}`,
      status: "trialing",
      currentPeriodEnd: new Date(Date.now() + config.pricing.trialDays * 86_400_000),
      cardFunding,
    };
  },

  async cancelAtPeriodEnd(subscriptionId) {
    console.log(`[fake-payments] cancel at period end: ${subscriptionId}`);
  },

  async applyRetentionOffer(subscriptionId, offer) {
    console.log(`[fake-payments] offer on ${subscriptionId}: ${offer.priceCents} cents/month for ${offer.months} month(s)`);
  },

  async cardUpdateUrl(_customerId, returnUrl) {
    console.log("[fake-payments] card update requested");
    return returnUrl;
  },

  async paymentMethodKind() {
    return null;
  },

  async paymentSummary(checkout) {
    return {
      card: "Visa •••• 4242",
      invoiceId: checkout.id.slice(0, 8).toUpperCase(),
      statementDescriptor: "IQBRISK",
    };
  },
};
