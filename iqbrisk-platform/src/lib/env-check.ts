const REQUIRED = [
  "APP_URL", "SITE_URL", "QUIZ_URL", "QUIZ_ORIGINS", "AUTH_SECRET", "DATABASE_PATH",
  "SUPPORT_EMAIL", "EMAIL_FROM", "RESEND_API_KEY",
  "STRIPE_SECRET_KEY", "STRIPE_PUBLISHABLE_KEY", "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PRICE_MONTHLY_USD", "STRIPE_PRICE_MONTHLY_EUR",
  "STRIPE_PRICE_TRIAL_USD", "STRIPE_PRICE_TRIAL_EUR",
  "STRIPE_PRICE_REPORT_USD", "STRIPE_PRICE_REPORT_EUR",
  "STRIPE_PRICE_MONTHLY_YEN", "STRIPE_PRICE_TRIAL_YEN", "STRIPE_PRICE_REPORT_YEN",
  "CRON_SECRET", "ANALYTICS_SECRET",
] as const;

/** Stops the server with a clear message instead of silently running with dev settings. */
export function checkProductionEnv() {
  const env = process.env;
  const problems: string[] = REQUIRED.filter((k) => !env[k]?.trim()).map((k) => `${k} is not set`);
  if (env.PAYMENT_PROVIDER !== "stripe") problems.push(`PAYMENT_PROVIDER must be "stripe" (is "${env.PAYMENT_PROVIDER ?? ""}")`);
  if (env.AUTH_SECRET && env.AUTH_SECRET.length < 32) problems.push("AUTH_SECRET must be at least 32 characters");
  if (env.APP_URL && !env.APP_URL.startsWith("https://")) problems.push("APP_URL must start with https://");

  if (problems.length) {
    console.error(`\n[startup] Refusing to start. Fix /etc/iqbrisk/iqbrisk.env:\n  - ${problems.join("\n  - ")}\n`);
    process.exit(1);
  }
  if (/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY ?? "")) {
    console.warn("[startup] Stripe is in TEST mode: no real payments.");
  }
}