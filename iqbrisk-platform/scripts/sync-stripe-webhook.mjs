#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import Stripe from "stripe";

function loadEnvFile(filepath) {
  if (!fs.existsSync(filepath)) return;
  const content = fs.readFileSync(filepath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (match) {
      const key = match[1];
      let val = match[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

// Load environment variables from .env and .env.local without external dependencies
loadEnvFile(path.resolve(process.cwd(), ".env"));
loadEnvFile(path.resolve(process.cwd(), ".env.local"));

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("❌ STRIPE_SECRET_KEY is not set in .env.local or environment.");
  process.exit(1);
}

const isLive = key.startsWith("sk_live_");
const isTest = key.startsWith("sk_test_");
console.log(`Connecting to Stripe (${isLive ? "LIVE mode" : isTest ? "TEST mode" : "custom key"})...`);

const stripe = new Stripe(key);

const REQUIRED_EVENTS = [
  "checkout.session.completed",
  "checkout.session.expired",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "charge.refunded",
  "charge.dispute.created",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "payment_intent.requires_action",
  "setup_intent.setup_failed",
  "setup_intent.requires_action",
  "invoice.paid",
  "invoice.payment_failed",
];

async function main() {
  const endpoints = await stripe.webhookEndpoints.list({ limit: 10 });
  console.log(`Found ${endpoints.data.length} webhook endpoint(s) in this Stripe account.\n`);

  if (endpoints.data.length === 0) {
    console.log("No webhook endpoints found.");
    const appUrl = process.env.APP_URL || process.env.SITE_URL;
    if (appUrl && !appUrl.includes("localhost")) {
      const webhookUrl = `${appUrl.replace(/\/$/, "")}/api/payments/stripe/webhook`;
      console.log(`Creating webhook endpoint for ${webhookUrl}...`);
      const created = await stripe.webhookEndpoints.create({
        url: webhookUrl,
        enabled_events: REQUIRED_EVENTS,
        description: "IQBrisk payment & funnel events",
      });
      console.log(`✅ Webhook created successfully (ID: ${created.id}).`);
      console.log(`Webhook secret (signing secret): ${created.secret}`);
      console.log(`Make sure to set STRIPE_WEBHOOK_SECRET in .env.local on your server.`);
    } else {
      console.log("To create one, specify your public production domain (e.g. APP_URL=https://app.iqbrisk.com).");
    }
    return;
  }

  for (const ep of endpoints.data) {
    console.log(`Endpoint ID: ${ep.id}`);
    console.log(`URL:         ${ep.url}`);
    console.log(`Status:      ${ep.status}`);

    const existingEvents = new Set(ep.enabled_events);
    const missing = REQUIRED_EVENTS.filter((e) => !existingEvents.has(e) && !existingEvents.has("*"));

    if (existingEvents.has("*")) {
      console.log("Events:      Listening to all events (*)");
    } else if (missing.length === 0) {
      console.log(`Events:      ✅ All ${REQUIRED_EVENTS.length} required events are already enabled.`);
    } else {
      console.log(`Events:      Missing ${missing.length} event(s):`);
      for (const m of missing) console.log(`             - ${m}`);

      const union = [...new Set([...ep.enabled_events, ...REQUIRED_EVENTS])];
      console.log(`Updating endpoint ${ep.id} to include missing events...`);
      const updated = await stripe.webhookEndpoints.update(ep.id, {
        enabled_events: union,
      });
      console.log(`✅ Endpoint ${updated.id} updated! Now listening to ${updated.enabled_events.length} events.`);
    }
    console.log("--------------------------------------------------");
  }
}

main().catch((err) => {
  console.error("Error communicating with Stripe:", err.message);
  process.exit(1);
});
