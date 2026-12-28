import "server-only";
import { and, count, eq, gt, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, funnelEvents, reportPurchases, subscriptionRenewals, subscriptions } from "@/db/schema";
import { config } from "./config";
import { dayKey, toUsdCents } from "./funnel";
import { storedFlowCacheKey } from "./quiz-flows";
import {
  buildCohortSlices,
  type CohortRenewalInput,
  type CohortReport,
  type CohortSubInput,
  type CohortTrialDeclineInput,
  type CohortTrialInput,
  type CohortUpsellInput,
  type CohortUserTrialRef,
} from "./cohort-metrics";

const ID_CHUNK = 500;

function normalizeCountry(code: string | null | undefined): string | null {
  const value = code?.trim().toUpperCase();
  return value && /^[A-Z]{2}$/.test(value) ? value : null;
}

function flowCondition(flowId?: string | null) {
  const key = storedFlowCacheKey(flowId);
  if (!key) return null;
  const flows = key.split(",");
  return flows.length === 1 ? eq(funnelEvents.flow, flows[0]!) : inArray(funnelEvents.flow, flows);
}

function buildCountryNames(codes: Iterable<string>): Record<string, string> {
  const names: Record<string, string> = { UNKNOWN: "Неизвестно" };
  let displayNames: Intl.DisplayNames | null = null;
  try {
    displayNames = new Intl.DisplayNames(["ru"], { type: "region" });
  } catch {
    displayNames = null;
  }
  for (const code of codes) {
    if (!code || code === "UNKNOWN") continue;
    let label = code;
    try {
      label = displayNames?.of(code) || code;
    } catch {}
    names[code] = label;
  }
  return names;
}

/**
 * Loads cohort revenue data for paid trial checkouts created in [since, until).
 * Returns atomic (country, day) slices so the UI can switch grouping instantaneously.
 */
export function cohortReport(
  since: Date | null,
  until: Date | null = null,
  flowId?: string | null,
  country?: string | null,
): CohortReport {
  const nowMs = Date.now();
  const normalizedFilterCountry = country && country !== "all" ? normalizeCountry(country) : null;
  const flowCond = flowCondition(flowId);

  // 1. Load candidate paid trial checkouts in acquisition window.
  const checkoutFilters = [
    inArray(checkouts.status, ["paid", "fulfilled"]),
    eq(checkouts.kind, "subscription"),
    gt(checkouts.amountCents, 0),
    since ? gte(checkouts.createdAt, since) : null,
    until ? lt(checkouts.createdAt, until) : null,
    flowCond
      ? inArray(
          checkouts.funnelSessionId,
          db.select({ sessionId: funnelEvents.sessionId }).from(funnelEvents).where(flowCond),
        )
      : null,
  ].filter((f) => f !== null);

  const rawTrials = db
    .select({
      id: checkouts.id,
      userId: checkouts.userId,
      email: checkouts.email,
      funnelSessionId: checkouts.funnelSessionId,
      country: checkouts.country,
      amountCents: checkouts.amountCents,
      currency: checkouts.currency,
      refundedAt: checkouts.refundedAt,
      createdAt: checkouts.createdAt,
    })
    .from(checkouts)
    .where(and(...checkoutFilters))
    .all();

  // Fill missing checkout countries from funnel_events by funnelSessionId.
  const sessionCountry = new Map<string, string>();
  const missingSessions = [
    ...new Set(
      rawTrials
        .filter((r) => !normalizeCountry(r.country) && r.funnelSessionId)
        .map((r) => r.funnelSessionId!),
    ),
  ];
  for (let i = 0; i < missingSessions.length; i += ID_CHUNK) {
    const chunk = missingSessions.slice(i, i + ID_CHUNK);
    const rows = db
      .select({ sessionId: funnelEvents.sessionId, country: funnelEvents.country })
      .from(funnelEvents)
      .where(and(inArray(funnelEvents.sessionId, chunk), isNotNull(funnelEvents.country)))
      .all();
    for (const row of rows) {
      const code = normalizeCountry(row.country);
      if (code && !sessionCountry.has(row.sessionId)) sessionCountry.set(row.sessionId, code);
    }
  }

  const trials: CohortTrialInput[] = [];
  for (const row of rawTrials) {
    const resolvedCountry =
      normalizeCountry(row.country) ??
      (row.funnelSessionId ? sessionCountry.get(row.funnelSessionId) : undefined) ??
      "UNKNOWN";
    if (normalizedFilterCountry && resolvedCountry !== normalizedFilterCountry) continue;
    trials.push({
      id: row.id,
      userId: row.userId,
      email: row.email,
      funnelSessionId: row.funnelSessionId,
      country: resolvedCountry,
      day: dayKey(row.createdAt),
      createdAtMs: row.createdAt.getTime(),
      amountCents: row.amountCents,
      currency: row.currency,
      refunded: row.refundedAt != null,
    });
  }

  // 2. Trial declines from funnel_events (anonymous checkout attempts in the same period/flow/country).
  const declineFilters = [
    eq(funnelEvents.step, "pay_declined"),
    since ? gte(funnelEvents.createdAt, since) : null,
    until ? lt(funnelEvents.createdAt, until) : null,
    flowCond,
    normalizedFilterCountry ? eq(funnelEvents.country, normalizedFilterCountry) : null,
  ].filter((f) => f !== null);

  const rawDeclines = db
    .select({
      country: funnelEvents.country,
      createdAt: funnelEvents.createdAt,
      sessionCount: count(),
    })
    .from(funnelEvents)
    .where(and(...declineFilters))
    .groupBy(funnelEvents.country, funnelEvents.createdAt)
    .all();

  const declineAgg = new Map<string, CohortTrialDeclineInput>();
  for (const row of rawDeclines) {
    const c = normalizeCountry(row.country) ?? "UNKNOWN";
    const day = dayKey(row.createdAt);
    const key = `${c}|${day}`;
    const existing = declineAgg.get(key);
    if (existing) existing.count += row.sessionCount;
    else declineAgg.set(key, { country: c, day, count: row.sessionCount });
  }
  const trialDeclines = [...declineAgg.values()];

  const trialIds = trials.map((t) => t.id);
  const userIds = [...new Set(trials.map((t) => t.userId).filter((id): id is string => Boolean(id)))];
  const sessionIds = [...new Set(trials.map((t) => t.funnelSessionId).filter((id): id is string => Boolean(id)))];

  // 3. All paid trials for cohort users (so multi-trial upsell attribution never double-counts).
  const allUserTrials: CohortUserTrialRef[] = [];
  for (let i = 0; i < userIds.length; i += ID_CHUNK) {
    const chunk = userIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({ id: checkouts.id, userId: checkouts.userId, createdAt: checkouts.createdAt })
      .from(checkouts)
      .where(
        and(
          inArray(checkouts.userId, chunk),
          inArray(checkouts.status, ["paid", "fulfilled"]),
          eq(checkouts.kind, "subscription"),
          gt(checkouts.amountCents, 0),
        ),
      )
      .all();
    for (const row of rows) {
      if (row.userId) {
        allUserTrials.push({ id: row.id, userId: row.userId, createdAtMs: row.createdAt.getTime() });
      }
    }
  }

  // 4. Upsells (report purchases) for cohort users (matched by userId, regardless of purchase date).
  const upsells: CohortUpsellInput[] = [];
  for (let i = 0; i < userIds.length; i += ID_CHUNK) {
    const chunk = userIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({
        id: reportPurchases.id,
        userId: reportPurchases.userId,
        createdAt: reportPurchases.createdAt,
        amountCents: reportPurchases.amountCents,
        currency: reportPurchases.currency,
        refundedAt: reportPurchases.refundedAt,
      })
      .from(reportPurchases)
      .where(inArray(reportPurchases.userId, chunk))
      .all();
    for (const row of rows) {
      upsells.push({
        id: row.id,
        userId: row.userId,
        createdAtMs: row.createdAt.getTime(),
        amountCents: row.amountCents,
        currency: row.currency,
        refunded: row.refundedAt != null,
      });
    }
  }

  // 5. Subscriptions for cohort trial checkouts (status + past_due failure codes).
  const subs: CohortSubInput[] = [];
  const subIdToCheckoutId = new Map<string, string>();
  for (let i = 0; i < trialIds.length; i += ID_CHUNK) {
    const chunk = trialIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({
        id: subscriptions.id,
        checkoutId: subscriptions.checkoutId,
        status: subscriptions.status,
        paymentFailCode: subscriptions.paymentFailCode,
      })
      .from(subscriptions)
      .where(inArray(subscriptions.checkoutId, chunk))
      .all();
    for (const row of rows) {
      if (!row.checkoutId) continue;
      subIdToCheckoutId.set(row.id, row.checkoutId);
      subs.push({
        checkoutId: row.checkoutId,
        status: row.status,
        paymentFailCode: row.paymentFailCode,
      });
    }
  }

  // 6. Renewals joined by subscriptionId or checkoutId (deduped by renewal id).
  const renewalMap = new Map<string, CohortRenewalInput>();
  const subIds = [...subIdToCheckoutId.keys()];
  for (let i = 0; i < subIds.length; i += ID_CHUNK) {
    const chunk = subIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({
        id: subscriptionRenewals.id,
        subscriptionId: subscriptionRenewals.subscriptionId,
        checkoutId: subscriptionRenewals.checkoutId,
        paidAt: subscriptionRenewals.paidAt,
        createdAt: subscriptionRenewals.createdAt,
        amountCents: subscriptionRenewals.amountCents,
        currency: subscriptionRenewals.currency,
        status: subscriptionRenewals.status,
        refundedAt: subscriptionRenewals.refundedAt,
      })
      .from(subscriptionRenewals)
      .where(inArray(subscriptionRenewals.subscriptionId, chunk))
      .all();
    for (const row of rows) {
      const ownerCheckoutId = subIdToCheckoutId.get(row.subscriptionId) ?? row.checkoutId;
      if (!ownerCheckoutId) continue;
      renewalMap.set(row.id, {
        id: row.id,
        checkoutId: ownerCheckoutId,
        paidAtMs: (row.paidAt ?? row.createdAt).getTime(),
        amountCents: row.amountCents,
        currency: row.currency,
        status: row.status,
        refunded: row.refundedAt != null,
      });
    }
  }
  for (let i = 0; i < trialIds.length; i += ID_CHUNK) {
    const chunk = trialIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({
        id: subscriptionRenewals.id,
        checkoutId: subscriptionRenewals.checkoutId,
        paidAt: subscriptionRenewals.paidAt,
        createdAt: subscriptionRenewals.createdAt,
        amountCents: subscriptionRenewals.amountCents,
        currency: subscriptionRenewals.currency,
        status: subscriptionRenewals.status,
        refundedAt: subscriptionRenewals.refundedAt,
      })
      .from(subscriptionRenewals)
      .where(inArray(subscriptionRenewals.checkoutId, chunk))
      .all();
    for (const row of rows) {
      if (!row.checkoutId || renewalMap.has(row.id)) continue;
      renewalMap.set(row.id, {
        id: row.id,
        checkoutId: row.checkoutId,
        paidAtMs: (row.paidAt ?? row.createdAt).getTime(),
        amountCents: row.amountCents,
        currency: row.currency,
        status: row.status,
        refunded: row.refundedAt != null,
      });
    }
  }

  // 7. Upsell declines scoped strictly to cohort trial sessions (any date).
  const upsellDeclinedSessions: string[] = [];
  for (let i = 0; i < sessionIds.length; i += ID_CHUNK) {
    const chunk = sessionIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({ sessionId: funnelEvents.sessionId })
      .from(funnelEvents)
      .where(and(eq(funnelEvents.step, "upsell_declined"), inArray(funnelEvents.sessionId, chunk)))
      .all();
    for (const row of rows) upsellDeclinedSessions.push(row.sessionId);
  }

  const { slices, skippedCurrencies } = buildCohortSlices({
    trials,
    allUserTrials,
    upsells,
    renewals: [...renewalMap.values()],
    subs,
    upsellDeclinedSessions,
    trialDeclines,
    toUsdCents,
    nowMs,
    trialDays: config.pricing.trialDays,
    r2Days: config.pricing.trialDays + 30,
  });

  const countryNames = buildCountryNames(new Set(slices.map((s) => s.country)));

  return {
    slices,
    countryNames,
    skippedCurrencies,
    usdPerEur: config.analytics.usdPerEur,
    usdPerJpy: config.analytics.usdPerJpy,
    trialDays: config.pricing.trialDays,
    r2Days: config.pricing.trialDays + 30,
    asOfDay: dayKey(new Date(nowMs)),
  };
}
