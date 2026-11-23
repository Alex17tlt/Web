export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  quizUrl: process.env.QUIZ_URL ?? "http://localhost:3000/test/index.html",
  quizOrigins: (process.env.QUIZ_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@iqbrisk.com",
  emailFrom: process.env.EMAIL_FROM ?? "IQBrisk <hello@iqbrisk.com>",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  paymentProvider: process.env.PAYMENT_PROVIDER ?? "fake",
  pricing: {
    currency: "USD", // default; Stripe may charge EUR instead (same amounts)
    trialCents: 99,
    monthlyCents: 3999,
    trialDays: Number(process.env.TRIAL_DAYS ?? 3),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
    priceMonthly: process.env.STRIPE_PRICE_MONTHLY ?? "",
    priceTrial: process.env.STRIPE_PRICE_TRIAL ?? "",
    automaticTax: process.env.STRIPE_AUTOMATIC_TAX === "true",
  },
  auth: {
    sessionTtl: "30d",
    welcomeLinkTtl: "30d",
    loginLinkTtl: "1h",
    sessionMaxAgeSeconds: 60 * 60 * 24 * 30,
    handoffWindowMs: 60 * 60 * 1000, // quiz → platform auto-login works for 1h after payment
    loginCodeTtlMinutes: 15,
    loginCodeMaxAttempts: 5,
    loginCodeMaxPerHour: 5,
  },
  /** Counter-offer in the cancel flow. Off unless CANCEL_OFFER_PERCENT is set. */
  cancelOffer: process.env.CANCEL_OFFER_PERCENT
    ? {
        percentOff: Number(process.env.CANCEL_OFFER_PERCENT),
        months: Number(process.env.CANCEL_OFFER_MONTHS ?? 1),
      }
    : null,
};

export function appUrl(path = "/") {
  return new URL(path, config.appUrl).toString();
}

export function quizCancelUrl() {
  const url = new URL(config.quizUrl);
  url.searchParams.set("checkout", "cancelled");
  return url.toString();
}
