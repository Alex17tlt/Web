import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Set STRIPE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const stripe = new Stripe(key);

// USD is the default currency; EUR is shown to eurozone customers. Amounts in cents.
const eur = (cents) => ({ eur: { unit_amount: cents, tax_behavior: "inclusive" } });

async function ensurePrice(lookupKey, params) {
  const found = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (found.data[0]) return found.data[0];
  return stripe.prices.create({ ...params, lookup_key: lookupKey });
}

const monthly = await ensurePrice("iqb_monthly", {
  currency: "usd",
  unit_amount: 3999,
  recurring: { interval: "month" },
  tax_behavior: "inclusive",
  currency_options: eur(3999),
  product_data: { name: "IQBrisk membership" },
});

const trial = await ensurePrice("iqb_trial", {
  currency: "usd",
  unit_amount: 99,
  tax_behavior: "inclusive",
  currency_options: eur(99),
  product_data: { name: "IQBrisk trial access" },
});

const report = await ensurePrice("iqb_report", {
  currency: "usd",
  unit_amount: 999,
  tax_behavior: "inclusive",
  currency_options: eur(999),
  product_data: { name: "IQBrisk detailed report" },
});

console.log("Paste into .env.local:");
console.log(`STRIPE_PRICE_MONTHLY=${monthly.id}`);
console.log(`STRIPE_PRICE_TRIAL=${trial.id}`);
console.log(`STRIPE_PRICE_REPORT=${report.id}`);