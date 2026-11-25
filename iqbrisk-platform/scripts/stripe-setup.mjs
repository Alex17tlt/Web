import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Set STRIPE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const stripe = new Stripe(key);

// Separate Price per currency. Do not run this against the live account: those prices already exist.
async function ensurePrice(lookupKey, params) {
  const found = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (found.data[0]) return found.data[0];
  return stripe.prices.create({ ...params, lookup_key: lookupKey });
}

const monthlyUsd = await ensurePrice("iqb_monthly_usd", {
  currency: "usd",
  unit_amount: 4199,
  recurring: { interval: "month" },
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk membership" },
});
const monthlyEur = await ensurePrice("iqb_monthly_eur", {
  currency: "eur",
  unit_amount: 3999,
  recurring: { interval: "month" },
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk membership" },
});
const trialUsd = await ensurePrice("iqb_trial_usd", {
  currency: "usd",
  unit_amount: 99,
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk trial access" },
});
const trialEur = await ensurePrice("iqb_trial_eur", {
  currency: "eur",
  unit_amount: 99,
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk trial access" },
});
const reportUsd = await ensurePrice("iqb_report_usd", {
  currency: "usd",
  unit_amount: 999,
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk detailed report" },
});
const reportEur = await ensurePrice("iqb_report_eur", {
  currency: "eur",
  unit_amount: 999,
  tax_behavior: "inclusive",
  product_data: { name: "IQBrisk detailed report" },
});

console.log("Paste into .env.local:");
console.log(`STRIPE_PRICE_MONTHLY_USD=${monthlyUsd.id}`);
console.log(`STRIPE_PRICE_MONTHLY_EUR=${monthlyEur.id}`);
console.log(`STRIPE_PRICE_TRIAL_USD=${trialUsd.id}`);
console.log(`STRIPE_PRICE_TRIAL_EUR=${trialEur.id}`);
console.log(`STRIPE_PRICE_REPORT_USD=${reportUsd.id}`);
console.log(`STRIPE_PRICE_REPORT_EUR=${reportEur.id}`);
