#!/usr/bin/env node
/**
 * Explains the gap between "Clicked Pay" (pay_card_submit / wallet click) and
 * "Trial Paid" (trial*). Read-only: it never writes to the database.
 *
 * Usage:
 *   DATABASE_PATH=/var/lib/iqbrisk/app.db STRIPE_SECRET_KEY=sk_live_... \
 *     node scripts/investigate-pay-gap.mjs [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--flow default] [--no-stripe]
 *
 * Omit STRIPE_SECRET_KEY (or pass --no-stripe) to classify from funnel events only.
 */
import Database from "better-sqlite3";
import Stripe from "stripe";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);

const DB_PATH = process.env.DATABASE_PATH ?? "./data/app.db";
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY ?? "";
const useStripe = Boolean(STRIPE_KEY) && !flag("no-stripe");

const dayKey = (d) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

const today = new Date();
const fromKey = arg("from", dayKey(today));
const toKey = arg("to", fromKey);
const flow = arg("flow", "");

const parseDay = (key) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) throw new Error(`Bad date "${key}", expected YYYY-MM-DD`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

const since = parseDay(fromKey);
const until = parseDay(toKey) + 86_400_000;

console.log(`\nPay gap · ${fromKey}${toKey !== fromKey ? ` → ${toKey}` : ""}${flow ? ` · flow=${flow}` : ""}`);
console.log(`DB: ${DB_PATH}   Stripe: ${useStripe ? "on" : "off"}`);

const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });

// ── 1. Load funnel events in range, grouped by session ────────────────────────
const where = ["created_at >= ?", "created_at < ?"];
const params = [since, until];
if (flow) {
  where.push("flow = ?");
  params.push(flow);
}
let events;
try {
  events = db
    .prepare(`SELECT session_id, step, created_at FROM funnel_events WHERE ${where.join(" AND ")}`)
    .all(...params);
} catch (err) {
  if (/no such table/i.test(err.message)) {
    console.error(`\nThis database has no funnel_events table: ${DB_PATH}`);
    console.error("It is probably the local dev DB, not the production copy.");
    console.error("Point DATABASE_PATH at the live app.db (or a copy of it) and run again.\n");
    db.close();
    process.exit(1);
  }
  throw err;
}

const bySession = new Map();
for (const row of events) {
  if (!bySession.has(row.session_id)) bySession.set(row.session_id, new Map());
  const prev = bySession.get(row.session_id).get(row.step);
  // (session_id, step) is unique, but keep the earliest if a DB ever disagrees.
  if (prev == null || row.created_at < prev) bySession.get(row.session_id).set(row.step, row.created_at);
}

// ── 2. Keep sessions that reached step 6 (card click or wallet click) ─────────
const STEP6 = ["pay_card_submit", "pay_click_apple", "pay_click_google", "pay_click_card"];
const clicked = [...bySession.entries()].filter(([, steps]) => STEP6.some((s) => steps.has(s)));

// ── 3. Classify by funnel events (paid first: a session can fail then succeed) ─
const has = (steps, pred) => [...steps.keys()].some(pred);
/** Real Stripe decline code from `dec_<code>`; the `pay_declined_*` rows are just method flags. */
const declineCodes = (steps) =>
  [...steps.keys()].filter((s) => s.startsWith("dec_")).map((s) => s.slice(4));
const validationCodes = (steps) => [...steps.keys()].filter((s) => s.startsWith("val_")).map((s) => s.slice(4));
const ERROR_STEPS = [
  "pay_card_error",
  "pay_card_loaderror",
  "pay_confirm_loaderror",
  "pay_confirm_unknown",
  "pay_confirm_exception",
];

function classifyFromEvents(steps) {
  if (has(steps, (s) => s === "trial" || s.startsWith("trial_"))) return { kind: "paid", code: null };
  if (has(steps, (s) => s.startsWith("dec_") || s.startsWith("pay_declined")))
    return { kind: "declined", code: declineCodes(steps).join(", ") || null };
  if (has(steps, (s) => s.startsWith("val_") || s === "pay_card_val_error"))
    return { kind: "blocked", code: validationCodes(steps).join(", ") || null };
  const err = ERROR_STEPS.filter((s) => steps.has(s));
  if (err.length) return { kind: "error", code: err.join(", ") };
  return { kind: "nosignal", code: null };
}

// ── 4. Ground truth from checkouts + Stripe for the non-paid sessions ─────────
const stripe = useStripe ? new Stripe(STRIPE_KEY) : null;
const checkoutStmt = db.prepare(
  "SELECT id, status, provider, provider_ref, fulfilled_at FROM checkouts WHERE funnel_session_id = ? ORDER BY created_at DESC LIMIT 1",
);

async function stripeStatus(provider, providerRef) {
  if (!stripe || !providerRef) return null;
  if (provider !== "stripe") return `(${provider})`;
  try {
    const s = await stripe.checkout.sessions.retrieve(providerRef);
    return `${s.status}${s.payment_status ? `/${s.payment_status}` : ""}`;
  } catch (err) {
    return `error: ${err.code ?? err.message ?? "unknown"}`;
  }
}

function verdict(kind, checkout, stripeText) {
  if (kind !== "nosignal") return kind;
  if (!checkout) return "no-checkout-row";
  if (stripeText && stripeText.startsWith("complete/paid")) return "PAID-BUT-UNFULFILLED";
  if (stripeText && stripeText.startsWith("complete")) return "pending-payment";
  if (stripeText && stripeText.startsWith("expired")) return "expired";
  if (stripeText && stripeText.startsWith("open")) return "abandoned";
  if (checkout.status === "fulfilled") return "fulfilled-but-unmarked";
  return "abandoned?";
}

const results = [];
for (const [sessionId, steps] of clicked) {
  const fromEvents = classifyFromEvents(steps);
  let checkout = null;
  let stripeText = null;
  if (fromEvents.kind !== "paid") {
    checkout = checkoutStmt.get(sessionId) ?? null;
    stripeText = checkout ? await stripeStatus(checkout.provider, checkout.provider_ref) : null;
  }
  results.push({ sessionId, steps, fromEvents, checkout, stripeText, verdict: verdict(fromEvents.kind, checkout, stripeText) });
}

// ── 5. Report ─────────────────────────────────────────────────────────────────
const short = (id) => (id ? id.slice(-12) : "—");
const label = {
  paid: "✅ paid",
  declined: "🏦 declined",
  blocked: "✏️  blocked",
  error: "⚠️  error",
  nosignal: "❓ no signal",
};

console.log("");

const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
console.log(pad("session", 10) + pad("event outcome", 16) + pad("verdict", 26) + pad("checkout", 11) + "stripe");
console.log("─".repeat(84));
for (const r of results) {
  console.log(
    pad(short(r.sessionId), 10) +
      pad(label[r.fromEvents.kind], 16) +
      pad(r.verdict, 26) +
      pad(r.checkout ? r.checkout.status : "—", 11) +
      (r.stripeText ?? (r.fromEvents.kind === "paid" ? "—" : "n/a")),
  );
}

const tally = (fn) => results.reduce((m, r) => m.set(fn(r), (m.get(fn(r)) ?? 0) + 1), new Map());
const byVerdict = tally((r) => r.verdict);
const paid = results.filter((r) => r.fromEvents.kind === "paid").length;

console.log("\nSummary");
console.log(`  clicked Pay      ${results.length}`);
console.log(`  paid             ${paid}`);
for (const [k, n] of [...byVerdict.entries()].sort((a, b) => b[1] - a[1])) {
  if (k === "paid") continue;
  console.log(`  ${pad(k, 24)} ${lpad(n, 3)}`);
}

const codes = results.filter((r) => r.fromEvents.code).map((r) => `${r.fromEvents.kind}:${r.fromEvents.code}`);
if (codes.length) console.log(`\n  codes: ${[...new Set(codes)].join("  ")}`);

const unfulfilled = results.filter((r) => r.verdict === "PAID-BUT-UNFULFILLED");
if (unfulfilled.length) {
  console.log(`\n  ⚠  ${unfulfilled.length} session(s) were charged by Stripe but never fulfilled.`);
  console.log(`     Check checkouts.status / fulfilled_at and the handoff + webhook logs for:`);
  for (const r of unfulfilled) console.log(`       ${r.sessionId}  checkout=${r.checkout?.id ?? "?"}`);
}

db.close();
