import "server-only";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { config } from "@/lib/config";
import { latestPaymentFailure, stripe } from "@/lib/payments/stripe";
import { summarizePastDue, type PastDueLookup, type PastDueSummary } from "@/lib/members-metrics";
import { loadMemberFlows } from "@/lib/members-report";
import { flowMatchesFilter } from "@/lib/quiz-flows";
import { hasAccess } from "@/lib/queries";

const CACHE_MS = 10 * 60_000;
const CONCURRENCY = 5;

export type PastDueResult = { status: "unavailable" } | ({ status: "ready" } & PastDueSummary);

let cached: { expires: number; rows: { userId: string; lookup: PastDueLookup }[] } | null = null;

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

    // The webhook stores the reason when a renewal fails. Rows that failed before that shipped have none: ask Stripe.
    const [invoices, fetched] = await Promise.all([
      s.invoices.list({ subscription: sub.providerSubscriptionId, limit: 1 }),
      sub.paymentFailCode ? Promise.resolve(null) : latestPaymentFailure(sub.providerCustomerId),
    ]);
    const code = sub.paymentFailCode ?? fetched?.code ?? null;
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
export async function loadPastDueIssues(flowId?: string | null): Promise<PastDueResult> {
  if (!config.stripe.secretKey) return { status: "unavailable" };

  if (!cached || cached.expires <= Date.now()) {
    const subs = localPastDue();
    const rows: { userId: string; lookup: PastDueLookup }[] = [];
    for (let i = 0; i < subs.length; i += CONCURRENCY) {
      const batch = subs.slice(i, i + CONCURRENCY);
      const lookups = await Promise.all(batch.map(lookupOne));
      for (let j = 0; j < batch.length; j++) rows.push({ userId: batch[j].userId, lookup: lookups[j] });
    }
    cached = { expires: Date.now() + CACHE_MS, rows };
  }

  const normalized = flowId && flowId !== "all" ? flowId : null;
  const flows = normalized ? loadMemberFlows() : null;
  const filtered = flows ? cached.rows.filter((r) => flowMatchesFilter(flows.get(r.userId), normalized)) : cached.rows;
  return { status: "ready" as const, ...summarizePastDue(filtered.map((r) => r.lookup)) };
}
