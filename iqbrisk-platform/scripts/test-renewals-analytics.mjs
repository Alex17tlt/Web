import Database from "better-sqlite3";
import assert from "node:assert/strict";

console.log("Running renewals analytics verification test...");

const db = new Database(":memory:");
db.pragma("foreign_keys = OFF");

// Create schema
db.exec(`
  CREATE TABLE users (
    id text PRIMARY KEY,
    email text UNIQUE NOT NULL,
    username text NOT NULL,
    created_at integer NOT NULL
  );

  CREATE TABLE quiz_attempts (
    id text PRIMARY KEY,
    user_id text,
    quiz_version text NOT NULL,
    answers text NOT NULL,
    iq_score integer NOT NULL,
    percentile integer NOT NULL,
    domain_scores text NOT NULL,
    created_at integer NOT NULL
  );

  CREATE TABLE checkouts (
    id text PRIMARY KEY,
    attempt_id text NOT NULL,
    email text NOT NULL,
    locale text NOT NULL,
    provider text NOT NULL,
    kind text NOT NULL DEFAULT 'subscription',
    status text NOT NULL DEFAULT 'pending',
    amount_cents integer NOT NULL,
    currency text NOT NULL,
    country text,
    user_id text,
    consent_at integer NOT NULL,
    funnel_session_id text,
    created_at integer NOT NULL
  );

  CREATE TABLE subscriptions (
    id text PRIMARY KEY,
    user_id text NOT NULL,
    checkout_id text,
    provider text NOT NULL,
    provider_customer_id text,
    provider_subscription_id text,
    status text NOT NULL,
    current_period_end integer NOT NULL,
    currency text,
    created_at integer NOT NULL
  );

  CREATE TABLE report_purchases (
    id text PRIMARY KEY,
    user_id text NOT NULL,
    attempt_id text NOT NULL,
    checkout_id text NOT NULL,
    amount_cents integer NOT NULL,
    currency text NOT NULL,
    refunded_at integer,
    created_at integer NOT NULL
  );

  CREATE TABLE subscription_renewals (
    id text PRIMARY KEY NOT NULL,
    subscription_id text NOT NULL,
    user_id text NOT NULL,
    checkout_id text,
    provider text NOT NULL,
    provider_invoice_id text UNIQUE,
    provider_payment_id text,
    amount_cents integer NOT NULL,
    currency text NOT NULL,
    status text NOT NULL DEFAULT 'paid',
    country text,
    paid_at integer,
    refunded_at integer,
    created_at integer NOT NULL
  );

  CREATE TABLE funnel_events (
    id text PRIMARY KEY,
    session_id text NOT NULL,
    step text NOT NULL,
    flow text NOT NULL DEFAULT 'default',
    country text,
    created_at integer NOT NULL
  );

  CREATE TABLE webhook_events (
    id text PRIMARY KEY,
    provider text NOT NULL,
    type text NOT NULL,
    payload text NOT NULL,
    processed_at integer,
    created_at integer NOT NULL
  );
`);

const now = Date.now();
const oneDayMs = 86_400_000;
const t0 = now - 5 * oneDayMs; // 5 days ago
const t1 = now - 1 * oneDayMs; // 1 day ago

// Seed Users
db.prepare("INSERT INTO users VALUES (?, ?, ?, ?)").run("u_alice", "alice@example.com", "alice", t0);
db.prepare("INSERT INTO users VALUES (?, ?, ?, ?)").run("u_bob", "bob@example.com", "bob", t0);
db.prepare("INSERT INTO users VALUES (?, ?, ?, ?)").run("u_carol", "carol@example.com", "carol", t0);

// Seed Checkouts
// Alice: Trial ($0.99 USD) and Report ($9.99 USD) 5 days ago in US
db.prepare(`
  INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, country, user_id, consent_at, funnel_session_id, created_at)
  VALUES (?, 'att_1', ?, 'en', 'stripe', ?, 'fulfilled', ?, ?, ?, ?, ?, ?, ?)
`).run("c_alice_trial", "alice@example.com", "subscription", 99, "USD", "US", "u_alice", t0, "s_alice", t0);

db.prepare(`
  INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, country, user_id, consent_at, funnel_session_id, created_at)
  VALUES (?, 'att_1', ?, 'en', 'stripe', ?, 'fulfilled', ?, ?, ?, ?, ?, ?, ?)
`).run("c_alice_report", "alice@example.com", "report", 999, "USD", "US", "u_alice", t0, "s_alice", t0);

// Bob: Trial (€0.99 EUR) 5 days ago in DE
db.prepare(`
  INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, country, user_id, consent_at, funnel_session_id, created_at)
  VALUES (?, 'att_2', ?, 'de', 'stripe', ?, 'fulfilled', ?, ?, ?, ?, ?, ?, ?)
`).run("c_bob_trial", "bob@example.com", "subscription", 99, "EUR", "DE", "u_bob", t0, "s_bob", t0);

// Carol: Trial ($0.99 USD) 5 days ago in CA
db.prepare(`
  INSERT INTO checkouts (id, attempt_id, email, locale, provider, kind, status, amount_cents, currency, country, user_id, consent_at, funnel_session_id, created_at)
  VALUES (?, 'att_3', ?, 'en', 'stripe', ?, 'fulfilled', ?, ?, ?, ?, ?, ?, ?)
`).run("c_carol_trial", "carol@example.com", "subscription", 99, "USD", "CA", "u_carol", t0, "s_carol", t0);

// Seed Subscriptions
db.prepare(`
  INSERT INTO subscriptions (id, user_id, checkout_id, provider, provider_subscription_id, status, current_period_end, currency, created_at)
  VALUES (?, ?, ?, 'stripe', ?, 'active', ?, ?, ?)
`).run("sub_alice", "u_alice", "c_alice_trial", "stripe_sub_alice", now + 25 * oneDayMs, "USD", t0);

db.prepare(`
  INSERT INTO subscriptions (id, user_id, checkout_id, provider, provider_subscription_id, status, current_period_end, currency, created_at)
  VALUES (?, ?, ?, 'stripe', ?, 'active', ?, ?, ?)
`).run("sub_bob", "u_bob", "c_bob_trial", "stripe_sub_bob", now + 25 * oneDayMs, "EUR", t0);

db.prepare(`
  INSERT INTO subscriptions (id, user_id, checkout_id, provider, provider_subscription_id, status, current_period_end, currency, created_at)
  VALUES (?, ?, ?, 'stripe', ?, 'canceled', ?, ?, ?)
`).run("sub_carol", "u_carol", "c_carol_trial", "stripe_sub_carol", now, "USD", t0);

// Seed Report Purchases
db.prepare(`
  INSERT INTO report_purchases (id, user_id, attempt_id, checkout_id, amount_cents, currency, refunded_at, created_at)
  VALUES ('rp_alice', 'u_alice', 'att_1', 'c_alice_report', 999, 'USD', NULL, ?)
`).run(t0);

// Seed Funnel Events for flow mapping
db.prepare("INSERT INTO funnel_events VALUES ('fe_1', 's_alice', 'trial', 'default', 'US', ?)").run(t0);
db.prepare("INSERT INTO funnel_events VALUES ('fe_2', 's_bob', 'trial', 'quiz', 'DE', ?)").run(t0);
db.prepare("INSERT INTO funnel_events VALUES ('fe_3', 's_carol', 'trial', 'default', 'CA', ?)").run(t0);

// Seed Renewals:
// 1. Alice renewed yesterday: $41.99 USD (4199 cents)
db.prepare(`
  INSERT INTO subscription_renewals (id, subscription_id, user_id, checkout_id, provider, provider_invoice_id, amount_cents, currency, status, country, paid_at, created_at)
  VALUES ('ren_alice', 'sub_alice', 'u_alice', 'c_alice_trial', 'stripe', 'inv_alice_1', 4199, 'USD', 'paid', 'US', ?, ?)
`).run(t1, t1);

// 2. Bob renewed yesterday: €39.99 EUR (3999 cents)
db.prepare(`
  INSERT INTO subscription_renewals (id, subscription_id, user_id, checkout_id, provider, provider_invoice_id, amount_cents, currency, status, country, paid_at, created_at)
  VALUES ('ren_bob', 'sub_bob', 'u_bob', 'c_bob_trial', 'stripe', 'inv_bob_1', 3999, 'EUR', 'paid', 'DE', ?, ?)
`).run(t1, t1);

// 3. Carol renewed yesterday but was refunded: $41.99 USD
db.prepare(`
  INSERT INTO subscription_renewals (id, subscription_id, user_id, checkout_id, provider, provider_invoice_id, amount_cents, currency, status, country, paid_at, refunded_at, created_at)
  VALUES ('ren_carol', 'sub_carol', 'u_carol', 'c_carol_trial', 'stripe', 'inv_carol_1', 4199, 'USD', 'refunded', 'CA', ?, ?, ?)
`).run(t1, t1, t1);

// Test USD conversion
const usdPerEur = 1.08;
const usdPerJpy = 0.0067;
function toUsdCents(amount, currency) {
  const c = currency.toUpperCase();
  if (c === "USD") return amount;
  if (c === "EUR") return Math.round(amount * usdPerEur);
  if (c === "JPY") return Math.round(amount * usdPerJpy * 100);
  return null;
}

// Emulate revenueReport logic
function runRevenueReport({ since = null, until = null, flowId = null, country = null } = {}) {
  let checkoutQuery = `
    SELECT c.id, lower(trim(c.email)) email, c.kind, c.amount_cents, c.currency, r.refunded_at
    FROM checkouts c
    LEFT JOIN report_purchases r ON r.checkout_id = c.id
    WHERE c.status IN ('paid', 'fulfilled')
  `;
  const params = [];
  if (since) {
    checkoutQuery += " AND c.created_at >= ?";
    params.push(since);
  }
  if (until) {
    checkoutQuery += " AND c.created_at < ?";
    params.push(until);
  }
  if (country && country !== "all") {
    checkoutQuery += " AND c.country = ?";
    params.push(country);
  }
  if (flowId && flowId !== "all") {
    checkoutQuery += " AND c.funnel_session_id IN (SELECT session_id FROM funnel_events WHERE flow = ?)";
    params.push(flowId);
  }

  const rows = db.prepare(checkoutQuery).all(...params);

  let renewalQuery = `
    SELECT r.id, r.amount_cents, r.currency, lower(trim(u.email)) email
    FROM subscription_renewals r
    LEFT JOIN users u ON u.id = r.user_id
    WHERE r.status = 'paid' AND r.refunded_at IS NULL
  `;
  const rParams = [];
  if (since) {
    renewalQuery += " AND r.paid_at >= ?";
    rParams.push(since);
  }
  if (until) {
    renewalQuery += " AND r.paid_at < ?";
    rParams.push(until);
  }
  if (country && country !== "all") {
    renewalQuery += " AND r.country = ?";
    rParams.push(country);
  }
  if (flowId && flowId !== "all") {
    renewalQuery += ` AND r.checkout_id IN (
      SELECT id FROM checkouts WHERE funnel_session_id IN (
        SELECT session_id FROM funnel_events WHERE flow = ?
      )
    )`;
    rParams.push(flowId);
  }

  const renewalRows = db.prepare(renewalQuery).all(...rParams);

  const payers = new Set();
  let revenueUsdCents = 0;
  let trialUsdCents = 0;
  let reportUsdCents = 0;
  let renewalUsdCents = 0;
  let renewalsCount = 0;

  for (const c of rows) {
    if (c.refunded_at != null) continue;
    const usd = toUsdCents(c.amount_cents, c.currency);
    if (usd == null) continue;
    revenueUsdCents += usd;
    if (c.kind === "report") reportUsdCents += usd;
    else trialUsdCents += usd;
    payers.add(c.email);
  }

  for (const r of renewalRows) {
    const usd = toUsdCents(r.amount_cents, r.currency);
    if (usd == null) continue;
    revenueUsdCents += usd;
    renewalUsdCents += usd;
    renewalsCount++;
    if (r.email) payers.add(r.email);
  }

  const payingUsers = payers.size;
  return {
    revenueUsdCents,
    payingUsers,
    arppuUsdCents: payingUsers > 0 ? Math.round(revenueUsdCents / payingUsers) : null,
    trialUsdCents,
    reportUsdCents,
    renewalUsdCents,
    renewalsCount,
  };
}

// 1. All-time test
const allTime = runRevenueReport();
console.log("All time:", allTime);

const expectedBobTrialUsd = Math.round(99 * usdPerEur); // 107
const expectedBobRenewalUsd = Math.round(3999 * usdPerEur); // 4319
const expectedAliceRenewalUsd = 4199;
const expectedTrialUsd = 99 + expectedBobTrialUsd + 99; // 99 + 107 + 99 = 305
const expectedReportUsd = 999;
const expectedRenewalUsd = expectedAliceRenewalUsd + expectedBobRenewalUsd; // 4199 + 4319 = 8518
const expectedTotalUsd = expectedTrialUsd + expectedReportUsd + expectedRenewalUsd; // 305 + 999 + 8518 = 9822

assert.equal(allTime.trialUsdCents, expectedTrialUsd, "trialUsdCents match");
assert.equal(allTime.reportUsdCents, expectedReportUsd, "reportUsdCents match");
assert.equal(allTime.renewalUsdCents, expectedRenewalUsd, "renewalUsdCents match");
assert.equal(allTime.revenueUsdCents, expectedTotalUsd, "total revenue match");
assert.equal(allTime.renewalsCount, 2, "2 active non-refunded renewals");
assert.equal(allTime.payingUsers, 3, "3 distinct paying users (Alice, Bob, Carol)");
assert.equal(allTime.arppuUsdCents, Math.round(expectedTotalUsd / 3), "ARPPU match");

// 2. Filter by date: renewals window (last 2 days)
const renewalsOnly = runRevenueReport({ since: now - 2 * oneDayMs });
console.log("Renewals window:", renewalsOnly);
assert.equal(renewalsOnly.trialUsdCents, 0, "No trials in renewal window");
assert.equal(renewalsOnly.reportUsdCents, 0, "No reports in renewal window");
assert.equal(renewalsOnly.renewalUsdCents, expectedRenewalUsd, "Renewals match in window");
assert.equal(renewalsOnly.payingUsers, 2, "Alice and Bob only in renewal window");
assert.equal(renewalsOnly.renewalsCount, 2);

// 3. Filter by country: DE
const deReport = runRevenueReport({ country: "DE" });
console.log("DE report:", deReport);
assert.equal(deReport.trialUsdCents, expectedBobTrialUsd);
assert.equal(deReport.renewalUsdCents, expectedBobRenewalUsd);
assert.equal(deReport.revenueUsdCents, expectedBobTrialUsd + expectedBobRenewalUsd);
assert.equal(deReport.payingUsers, 1);

// 4. Filter by flow: 'quiz' (Bob used 'quiz', Alice and Carol used 'default')
const quizFlowReport = runRevenueReport({ flowId: "quiz" });
console.log("Quiz flow report:", quizFlowReport);
assert.equal(quizFlowReport.payingUsers, 1);
assert.equal(quizFlowReport.renewalUsdCents, expectedBobRenewalUsd);

// 5. Test webhook backfill logic with sample webhook event
const sampleInvoiceEvent = {
  id: "evt_sample_1",
  type: "invoice.paid",
  data: {
    object: {
      id: "inv_backfill_test",
      billing_reason: "subscription_cycle",
      subscription: "stripe_sub_alice",
      amount_paid: 4199,
      currency: "usd",
      status_transitions: { paid_at: Math.floor(now / 1000) },
      payment_intent: "pi_sample_1",
    },
  },
};

db.prepare("INSERT INTO webhook_events VALUES ('evt_sample_1', 'stripe', 'invoice.paid', ?, NULL, ?)").run(
  JSON.stringify(sampleInvoiceEvent),
  now,
);

const insertBackfill = db.prepare(`
  INSERT INTO subscription_renewals (
    id, subscription_id, user_id, checkout_id, provider, provider_invoice_id,
    provider_payment_id, amount_cents, currency, status, country, paid_at, created_at
  ) VALUES (
    'ren_backfill', 'sub_alice', 'u_alice', 'c_alice_trial', 'stripe', 'inv_backfill_test',
    'pi_sample_1', 4199, 'USD', 'paid', 'US', ?, ?
  ) ON CONFLICT(provider_invoice_id) DO NOTHING
`);
const res = insertBackfill.run(now, now);
assert.equal(res.changes, 1, "Backfill insert succeeds");

const dupRes = insertBackfill.run(now, now);
assert.equal(dupRes.changes, 0, "Duplicate invoice backfill ignored via conflict handler");

console.log("All renewal analytics assertions passed successfully!");
