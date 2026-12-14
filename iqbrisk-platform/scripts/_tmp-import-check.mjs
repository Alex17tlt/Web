import Database from "better-sqlite3";
import fs from "node:fs";

const file = "data/_tmp-import-check.db";
fs.mkdirSync("data", { recursive: true });
fs.rmSync(file, { force: true });
const sqlite = new Database(file);
sqlite.exec(`
  CREATE TABLE users (id text PRIMARY KEY, email text NOT NULL, username text NOT NULL, created_at integer NOT NULL);
  CREATE TABLE quiz_attempts (id text PRIMARY KEY, user_id text, quiz_version text NOT NULL, answers text NOT NULL, iq_score integer NOT NULL, percentile integer NOT NULL, domain_scores text NOT NULL, created_at integer NOT NULL);
  CREATE TABLE checkouts (
    id text PRIMARY KEY, attempt_id text NOT NULL, email text NOT NULL, locale text NOT NULL, provider text NOT NULL,
    kind text NOT NULL, status text NOT NULL, amount_cents integer NOT NULL, currency text NOT NULL,
    country text, user_id text, consent_at integer NOT NULL, funnel_session_id text, created_at integer NOT NULL
  );
  CREATE TABLE subscriptions (
    id text PRIMARY KEY, user_id text NOT NULL, checkout_id text, provider text NOT NULL,
    status text NOT NULL, current_period_end integer NOT NULL, currency text, created_at integer NOT NULL
  );
  CREATE TABLE report_purchases (
    id text PRIMARY KEY, user_id text NOT NULL, attempt_id text NOT NULL, checkout_id text NOT NULL,
    amount_cents integer NOT NULL, currency text NOT NULL, refunded_at integer, created_at integer NOT NULL
  );
  CREATE TABLE funnel_events (
    id text PRIMARY KEY, session_id text NOT NULL, step text NOT NULL, flow text NOT NULL DEFAULT 'default',
    country text, value integer, created_at integer NOT NULL
  );
`);
sqlite.close();
process.env.DATABASE_PATH = file;

const day = 86_400_000;
const now = Date.now();
const { revenueReport, trialRenewalReport, renewalForecastReport } = await import("../src/lib/funnel.ts");
const db = new Database(file);
const insertUser = db.prepare("INSERT INTO users (id, email, username, created_at) VALUES (?, ?, ?, ?)");
const insertAttempt = db.prepare("INSERT INTO quiz_attempts (id, user_id, quiz_version, answers, iq_score, percentile, domain_scores, created_at) VALUES (?, ?, 'default', '[]', 100, 50, '{}', ?)");
const insertCheckout = db.prepare(`INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, country, user_id, consent_at, funnel_session_id, created_at)
  VALUES (?, ?, ?, 'en', 'stripe', ?, 'fulfilled', ?, ?, ?, ?, ?, ?, ?)`);
const insertSub = db.prepare("INSERT INTO subscriptions (id, user_id, checkout_id, provider, status, current_period_end, currency, created_at) VALUES (?, ?, ?, 'stripe', ?, ?, ?, ?)");
const insertRenewal = db.prepare(`INSERT INTO subscription_renewals (id, subscription_id, user_id, checkout_id, provider, provider_invoice_id, amount_cents, currency, status, country, paid_at, refunded_at, created_at)
  VALUES (?, ?, ?, ?, 'stripe', ?, ?, ?, 'paid', 'US', ?, ?, ?)`);
const insertReport = db.prepare("INSERT INTO report_purchases (id, user_id, attempt_id, checkout_id, amount_cents, currency, refunded_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");

function person(id, email) {
  insertUser.run(id, email, id, now);
  insertAttempt.run("a_" + id, id, now);
}

person("matured", "matured@x.com");
person("churned", "churned@x.com");
person("fresh", "fresh@x.com");
person("refunded", "refunded@x.com");
person("canceling", "canceling@x.com");
person("upsell", "upsell@x.com");

insertCheckout.run("c_matured", "a_matured", "matured@x.com", "subscription", 99, "USD", "US", "matured", now, "s1", now - 10 * day);
insertCheckout.run("c_churned", "a_churned", "churned@x.com", "subscription", 99, "EUR", "DE", "churned", now, "s2", now - 10 * day);
insertCheckout.run("c_fresh", "a_fresh", "fresh@x.com", "subscription", 99, "USD", "US", "fresh", now, "s3", now - day);
insertCheckout.run("c_refunded", "a_refunded", "refunded@x.com", "subscription", 99, "USD", "US", "refunded", now, "s4", now - 10 * day);
insertCheckout.run("c_canceling", "a_canceling", "canceling@x.com", "subscription", 99, "USD", "US", "canceling", now, "s5", now - day);
insertCheckout.run("c_upsell", "a_upsell", "upsell@x.com", "report", 999, "USD", "US", "upsell", now, null, now - day);
insertReport.run("p_upsell", "upsell", "a_upsell", "c_upsell", 999, "USD", null, now - day);

insertSub.run("sub_matured", "matured", "c_matured", "active", now + 20 * day, "USD", now - 10 * day);
insertSub.run("sub_churned", "churned", "c_churned", "canceled", now - day, "EUR", now - 10 * day);
insertSub.run("sub_fresh", "fresh", "c_fresh", "trialing", now + day, "USD", now - day);
insertSub.run("sub_refunded", "refunded", "c_refunded", "canceled", now - day, "USD", now - 10 * day);
insertSub.run("sub_canceling", "canceling", "c_canceling", "canceling", now + day, "USD", now - day);

insertRenewal.run("ren_matured", "sub_matured", "matured", "c_matured", "inv1", 4199, "USD", now - day, null, now - day);
insertRenewal.run("ren_refunded", "sub_refunded", "refunded", "c_refunded", "inv2", 4199, "USD", now - day, now, now - day);
db.close();

const revenue = revenueReport(null);
const cohort = trialRenewalReport(null);
const forecast = renewalForecastReport(cohort.rate);
console.log(JSON.stringify({ revenue: { trialCount: revenue.trialCount, upsellCount: revenue.upsellCount, trialPrices: revenue.trialPrices, upsellPrices: revenue.upsellPrices, trialUsd: revenue.trialUsdCents, upsellUsd: revenue.reportUsdCents, renewalUsd: revenue.renewalUsdCents }, cohort, forecast }, null, 2));
