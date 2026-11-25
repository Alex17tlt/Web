export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  siteUrl: process.env.SITE_URL ?? "https://iqbrisk.com", // landing page (legal pages live there)
  quizUrl: process.env.QUIZ_URL ?? "http://localhost:3000/test/index.html",
  quizOrigins: (process.env.QUIZ_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  /** Temporary quiz "Skip to email" button. Off unless QUIZ_SKIP=true. Bracket access so a restart picks up a change without a rebuild. */
  quizSkip: process.env["QUIZ_SKIP"] === "true",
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
    currency: "USD", // default; Stripe may charge EUR instead (same amounts)
    trialCents: 99,
    monthlyCents: 3999,
    reportCents: 999,
    trialDays: Number(process.env.TRIAL_DAYS ?? 3),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? "",
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
    priceMonthly: process.env.STRIPE_PRICE_MONTHLY ?? "",
    priceTrial: process.env.STRIPE_PRICE_TRIAL ?? "",
    priceReport: process.env.STRIPE_PRICE_REPORT ?? "",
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

export function appUrl(path = "/") {
  return new URL(path, config.appUrl).toString();
}

export function quizCancelUrl() {
  const url = new URL(config.quizUrl);
  url.searchParams.set("checkout", "cancelled");
  return url.toString();
}
