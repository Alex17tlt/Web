export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  quizUrl: process.env.QUIZ_URL ?? "http://localhost:3000/dev-quiz.html",
  quizOrigins: (process.env.QUIZ_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@iqbrisk.com",
  emailFrom: process.env.EMAIL_FROM ?? "IQBrisk <hello@iqbrisk.com>",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  paymentProvider: process.env.PAYMENT_PROVIDER ?? "fake",
  pricing: {
    currency: "USD",
    trialCents: 99,
    monthlyCents: 3999,
    trialDays: Number(process.env.TRIAL_DAYS ?? 7),
  },
  auth: {
    sessionTtl: "30d",
    welcomeLinkTtl: "30d",
    loginLinkTtl: "1h",
    sessionMaxAgeSeconds: 60 * 60 * 24 * 30,
    handoffWindowMs: 60 * 60 * 1000, // quiz → platform auto-login works for 1h after payment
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