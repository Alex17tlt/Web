import Database from "better-sqlite3";

const db = new Database("./data/app.db", { readonly: true });
const rows = db
  .prepare(
    `SELECT status, upper(currency) currency, kind, COUNT(*) n, SUM(amount_cents) cents
     FROM checkouts GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`,
  )
  .all();
console.log(JSON.stringify(rows, null, 2));
const refunds = db.prepare("SELECT COUNT(*) n FROM report_purchases WHERE refunded_at IS NOT NULL").get();
console.log("refunds", refunds.n);

const usdPerEur = 1.08;
const usdPerJpy = 0.0067;
function toUsd(amount, currency) {
  if (currency === "USD") return amount;
  if (currency === "EUR") return Math.round(amount * usdPerEur);
  if (currency === "JPY") return Math.round(amount * usdPerJpy * 100);
  return null;
}

const charges = db
  .prepare(
    `SELECT c.id, lower(trim(c.email)) email, c.kind, c.amount_cents amount, upper(c.currency) currency,
            MAX(CASE WHEN r.refunded_at IS NOT NULL THEN 1 ELSE 0 END) refunded
     FROM checkouts c
     LEFT JOIN report_purchases r ON r.checkout_id = c.id
     WHERE c.status IN ('paid', 'fulfilled')
     GROUP BY c.id`,
  )
  .all();

const payers = new Set();
let revenue = 0;
let trial = 0;
let report = 0;
const skipped = new Set();
for (const charge of charges) {
  if (charge.refunded) continue;
  const usd = toUsd(charge.amount, charge.currency);
  if (usd == null) {
    skipped.add(charge.currency);
    continue;
  }
  revenue += usd;
  if (charge.kind === "report") report += usd;
  else trial += usd;
  payers.add(charge.email);
}
const users = payers.size;
console.log({
  charges: charges.length,
  revenue,
  trial,
  report,
  users,
  arppu: users ? Math.round(revenue / users) : null,
  skipped: [...skipped],
});
