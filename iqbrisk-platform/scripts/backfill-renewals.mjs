#!/usr/bin/env node
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

function loadEnvFile(filepath) {
  if (!fs.existsSync(filepath)) return;
  const content = fs.readFileSync(filepath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (match) {
      let val = match[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[match[1]] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env"));
loadEnvFile(path.resolve(process.cwd(), ".env.local"));

const dbPath = process.argv[2] || process.env.DATABASE_PATH || "./data/app.db";
if (!fs.existsSync(dbPath)) {
  console.log(`Database at ${dbPath} not found. Skipping backfill.`);
  process.exit(0);
}

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");

// Ensure subscription_renewals table exists
db.exec(`
  CREATE TABLE IF NOT EXISTS subscription_renewals (
    id text PRIMARY KEY NOT NULL,
    subscription_id text NOT NULL REFERENCES subscriptions(id),
    user_id text NOT NULL REFERENCES users(id),
    checkout_id text REFERENCES checkouts(id),
    provider text NOT NULL,
    provider_invoice_id text,
    provider_payment_id text,
    amount_cents integer NOT NULL,
    currency text NOT NULL,
    status text NOT NULL DEFAULT 'paid',
    country text,
    paid_at integer,
    refunded_at integer,
    created_at integer NOT NULL
  );
  CREATE INDEX IF NOT EXISTS subscription_renewals_sub_idx ON subscription_renewals(subscription_id);
  CREATE INDEX IF NOT EXISTS subscription_renewals_user_idx ON subscription_renewals(user_id);
  CREATE INDEX IF NOT EXISTS subscription_renewals_checkout_idx ON subscription_renewals(checkout_id);
  CREATE UNIQUE INDEX IF NOT EXISTS subscription_renewals_provider_invoice_idx ON subscription_renewals(provider_invoice_id);
`);

const idOf = (val) => (typeof val === "string" ? val : val && typeof val === "object" ? val.id : null);

const webhookRows = db
  .prepare("SELECT id, payload FROM webhook_events WHERE type = 'invoice.paid'")
  .all();

console.log(`Found ${webhookRows.length} invoice.paid webhook events.`);

let scanned = 0;
let inserted = 0;
let skipped = 0;
let missingSub = 0;

const insertStmt = db.prepare(`
  INSERT INTO subscription_renewals (
    id, subscription_id, user_id, checkout_id, provider, provider_invoice_id,
    provider_payment_id, amount_cents, currency, status, country, paid_at, created_at
  ) VALUES (
    @id, @subscriptionId, @userId, @checkoutId, @provider, @providerInvoiceId,
    @providerPaymentId, @amountCents, @currency, @status, @country, @paidAt, @createdAt
  ) ON CONFLICT(provider_invoice_id) DO NOTHING
`);

const findSubStmt = db.prepare(`
  SELECT s.id, s.user_id, s.checkout_id, s.currency, c.country
  FROM subscriptions s
  LEFT JOIN checkouts c ON c.id = s.checkout_id
  WHERE s.provider_subscription_id = ?
  ORDER BY s.created_at DESC
  LIMIT 1
`);

for (const row of webhookRows) {
  scanned++;
  let event;
  try {
    event = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
  } catch {
    skipped++;
    continue;
  }

  const inv = event?.data?.object;
  if (!inv) {
    skipped++;
    continue;
  }

  if (inv.billing_reason !== "subscription_cycle" || !inv.amount_paid) {
    skipped++;
    continue;
  }

  const subId = idOf(inv.subscription ?? inv.parent?.subscription_details?.subscription);
  if (!subId) {
    skipped++;
    continue;
  }

  const sub = findSubStmt.get(subId);
  if (!sub) {
    missingSub++;
    continue;
  }

  const paidAt = (inv.status_transitions?.paid_at ?? Math.floor(Date.now() / 1000)) * 1000;
  const paymentIntentId = idOf(inv.payment_intent);
  const currency = (inv.currency ?? sub.currency ?? "usd").toUpperCase();

  const res = insertStmt.run({
    id: crypto.randomUUID(),
    subscriptionId: sub.id,
    userId: sub.user_id,
    checkoutId: sub.checkout_id || null,
    provider: "stripe",
    providerInvoiceId: inv.id,
    providerPaymentId: paymentIntentId,
    amountCents: inv.amount_paid,
    currency,
    status: "paid",
    country: sub.country || null,
    paidAt,
    createdAt: Date.now(),
  });

  if (res.changes > 0) {
    inserted++;
  } else {
    skipped++;
  }
}

console.log({
  scanned,
  inserted,
  skipped,
  missingSub,
});
