import "server-only";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { config } from "@/lib/config";
import { stripe } from "@/lib/payments/stripe";
import { summarizePastDue, type PastDueLookup, type PastDueSummary } from "@/lib/members-metrics";
import { hasAccess } from "@/lib/queries";

const CACHE_MS = 10 * 60_000;
const CONCURRENCY = 5;

export type PastDueResult = { status: "unavailable" } | ({ status: "ready" } & PastDueSummary);

let cached: { expires: number; value: Extract<PastDueResult, { status: "ready" }> } | null = null;

/** Members whose latest subscription is past_due here and still has access (the "payment issue" members). */
function localPastDue() {
  const latest = new Map<string, typeof subscriptions.$inferSelect>();
  for (const sub of db.select().from(subscriptions).all()) {
    const prev = latest.get(sub.userId);
    if (!prev || sub.createdAt.getTime() > prev.createdAt.getTime()) latest.set(sub.userId, sub);
  }
  return [...latest.values()].filter((sub) => sub.status === "past_due" && hasAccess(sub));
}

async function lookupOne(sub: typeof subscriptions.$inferSelect): Promise<PastDueLookup> {
  const failed: PastDueLookup = { stripeStatus: null, code: null, noRetryLeft: false };
  if (!sub.providerSubscriptionId) return failed;
  try {
    const s = stripe();
    const live = await s.subscriptions.retrieve(sub.providerSubscriptionId);
    // Stripe no longer shows past_due: our row is stale, nothing more to look up.
    if (live.status !== "past_due") return { stripeStatus: live.status, code: null, noRetryLeft: false };

    const [invoices, intents] = await Promise.all([
      s.invoices.list({ subscription: sub.providerSubscriptionId, limit: 1 }),
      sub.providerCustomerId ? s.paymentIntents.list({ customer: sub.providerCustomerId, limit: 5 }) : Promise.resolve(null),
    ]);
    const failedIntent = intents?.data.find((pi) => pi.status !== "succeeded" && pi.last_payment_error);
    const err = failedIntent?.last_payment_error;
    const code = err?.decline_code || err?.code || null;
    return { stripeStatus: live.status, code, noRetryLeft: invoices.data[0]?.next_payment_attempt == null };
  } catch (err) {
    console.error("[past-due] stripe lookup failed", sub.id, err);
    return failed;
  }
}

/**
 * Why members marked past_due could not be charged, straight from Stripe. We never stored the reason:
 * a failed renewal only flips the local status. Cached for ten minutes; one Stripe failure never breaks the page.
 */
export async function loadPastDueIssues(): Promise<PastDueResult> {
  if (!config.stripe.secretKey) return { status: "unavailable" };
  if (cached && cached.expires > Date.now()) return cached.value;

  const subs = localPastDue();
  const rows: PastDueLookup[] = [];
  for (let i = 0; i < subs.length; i += CONCURRENCY) {
    rows.push(...(await Promise.all(subs.slice(i, i + CONCURRENCY).map(lookupOne))));
  }
  const value = { status: "ready" as const, ...summarizePastDue(rows) };
  cached = { expires: Date.now() + CACHE_MS, value };
  return value;
}
