export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  siteUrl: process.env.SITE_URL ?? "https://iqbrisk.com", // landing page (legal pages live there)
  quizUrl: process.env.QUIZ_URL ?? "http://localhost:3000/test/index.html",
  quizOrigins: (process.env.QUIZ_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  /** Temporary quiz "Skip to email" button. Off unless QUIZ_SKIP=true. Bracket access so a restart picks up a change without a rebuild. */
  quizSkip: process.env["QUIZ_SKIP"] === "true",
  /** Quiz URL `?bypass=<secret>` completes checkout without Stripe. Empty = off. Bracket access so a restart picks it up. */
  devCheckoutSecret: process.env["DEV_CHECKOUT_SECRET"] ?? "",
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@iqbrisk.com",
  emailFrom: process.env.EMAIL_FROM ?? "IQBrisk <hello@iqbrisk.com>",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  paymentProvider: process.env.PAYMENT_PROVIDER ?? "fake",
  /** Header carrying the visitor's country (CloudFront sets CloudFront-Viewer-Country). */
  geoHeader: process.env.GEO_COUNTRY_HEADER ?? "cloudfront-viewer-country",
  devCountry: process.env.NODE_ENV !== "production" ? (process.env.DEV_COUNTRY ?? "") : "",
  cronSecret: process.env.CRON_SECRET ?? "",
  /** Password for the private /funnel drop-off page. Empty in local dev leaves the page open. */
  analyticsSecret: process.env.ANALYTICS_SECRET ?? "",
  reminders: {
    trialHoursBefore: Number(process.env.TRIAL_REMINDER_HOURS ?? 24),
  },
  pricing: {
    currency: "USD", // default; eurozone visitors are charged EUR, Japan is charged JPY
    trialCents: 99, // $0.99, €0.99, and ¥99
    reportCents: 999, // $9.99, €9.99, and ¥999
    trialDays: Number(process.env.TRIAL_DAYS ?? 3),
  },
  /** List rates for the analytics revenue view. Not the rate Stripe settled that day. */
  analytics: {
    usdPerEur: 1.08,
    usdPerJpy: 0.0067, // about 150 yen per dollar
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? "",
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
    priceMonthlyUsd: process.env.STRIPE_PRICE_MONTHLY_USD ?? "",
    priceMonthlyEur: process.env.STRIPE_PRICE_MONTHLY_EUR ?? "",
    priceTrialUsd: process.env.STRIPE_PRICE_TRIAL_USD ?? "",
    priceTrialEur: process.env.STRIPE_PRICE_TRIAL_EUR ?? "",
    priceReportUsd: process.env.STRIPE_PRICE_REPORT_USD ?? "",
    priceReportEur: process.env.STRIPE_PRICE_REPORT_EUR ?? "",
    priceMonthlyYen: process.env.STRIPE_PRICE_MONTHLY_YEN ?? "",
    priceTrialYen: process.env.STRIPE_PRICE_TRIAL_YEN ?? "",
    priceReportYen: process.env.STRIPE_PRICE_REPORT_YEN ?? "",
    automaticTax: process.env.STRIPE_AUTOMATIC_TAX === "true",
  },
  auth: {
    sessionTtl: "30d",
    welcomeLinkTtl: "30d",
    loginLinkTtl: "1h",
    reminderLinkTtl: "3d", // links in billing emails (manage / cancel / update card)
    sessionMaxAgeSeconds: 60 * 60 * 24 * 30,
    handoffWindowMs: 60 * 60 * 1000, // quiz → platform auto-login works for 1h after payment
    loginCodeTtlMinutes: 15,
    loginCodeMaxAttempts: 5,
    loginCodeMaxPerHour: 5,
  },
  /** Counter-offer in the cancel flow: $1 a month for 3 months ($3 total), then the regular price. */
  cancelOffer: {
    priceCents: 100,
    months: 3,
  },
};

/**
 * Price IDs and amounts for a checkout currency. Amounts are Stripe minor units:
 * cents for USD/EUR, whole yen for JPY (¥99, ¥4,199, ¥999 — the USD figures with the decimal removed).
 * `oldCents` is the crossed-out quiz price (86% off the trial). Anything else uses USD.
 */
export function offerFor(currency: string) {
  const code = currency.toUpperCase();
  if (code === "EUR") {
    return {
      currency: "EUR" as const,
      trialCents: config.pricing.trialCents,
      monthlyCents: 3999, // €39.99
      reportCents: config.pricing.reportCents,
      oldCents: 699,
      priceMonthly: config.stripe.priceMonthlyEur,
      priceTrial: config.stripe.priceTrialEur,
      priceReport: config.stripe.priceReportEur,
    };
  }
  if (code === "JPY") {
    return {
      currency: "JPY" as const,
      trialCents: config.pricing.trialCents, // ¥99
      monthlyCents: 4199, // ¥4,199
      reportCents: config.pricing.reportCents, // ¥999
      oldCents: 699, // ¥699
      priceMonthly: config.stripe.priceMonthlyYen,
      priceTrial: config.stripe.priceTrialYen,
      priceReport: config.stripe.priceReportYen,
    };
  }
  return {
    currency: "USD" as const,
    trialCents: config.pricing.trialCents,
    monthlyCents: 4199, // $41.99
    reportCents: config.pricing.reportCents,
    oldCents: 699,
    priceMonthly: config.stripe.priceMonthlyUsd,
    priceTrial: config.stripe.priceTrialUsd,
    priceReport: config.stripe.priceReportUsd,
  };
}

export function appUrl(path = "/") {
  return new URL(path, config.appUrl).toString();
}

export function quizCancelUrl() {
  const url = new URL(config.quizUrl);
  url.searchParams.set("checkout", "cancelled");
  return url.toString();
}
