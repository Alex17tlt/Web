import "server-only";
import { and, eq, gt, gte, inArray, lt, min } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, funnelEvents, reportPurchases, subscriptionRenewals, subscriptions } from "@/db/schema";
import { ensureAdSpendSynced, readStoredAdSpend, type MetaFunnel } from "./ad-spend-store";
import { config } from "./config";
import { dayKey, toUsdCents, utcDay } from "./funnel";
import { META_FUNNELS } from "./meta-insights";
import {
  buildPredictsDailySlices,
  type PredictsDataset,
  type PredictsRenewalInput,
  type PredictsTrialInput,
  type PredictsUpsellInput,
  type PredictsUserTrialRef,
} from "./predicts-metrics";
import { storedFlowCacheKey } from "./quiz-flows";

const ID_CHUNK = 500;

function flowCondition(flowId?: string | null) {
  const key = storedFlowCacheKey(flowId);
  if (!key) return null;
  const flows = key.split(",");
  return flows.length === 1 ? eq(funnelEvents.flow, flows[0]!) : inArray(funnelEvents.flow, flows);
}

export function metaFunnelsForFlow(flow: string): MetaFunnel[] {
  if (flow === "test") return ["/test"];
  if (flow === "quiz") return ["/quiz"];
  return [...META_FUNNELS];
}

export function earliestCheckoutDay(): string | null {
  try {
    const row = db
      .select({ at: min(checkouts.createdAt) })
      .from(checkouts)
      .where(and(inArray(checkouts.status, ["paid", "fulfilled"]), eq(checkouts.kind, "subscription"), gt(checkouts.amountCents, 0)))
      .all()[0];
    if (!row?.at) return null;
    const at = row.at instanceof Date ? row.at : new Date(row.at);
    return Number.isNaN(at.getTime()) ? null : dayKey(at);
  } catch {
    return null;
  }
}

export async function loadPredictsDataset(input: {
  fromKey: string;
  toKey: string;
  asOfDay: string;
  todayKey: string;
  flow: string; // "all" | "test" | "quiz"
}): Promise<PredictsDataset> {
  const { fromKey, toKey, asOfDay, todayKey, flow } = input;
  const since = utcDay(fromKey);
  const toDayStart = utcDay(toKey);
  const until = toDayStart ? new Date(toDayStart.getTime() + 86_400_000) : null;
  const asOfStart = utcDay(asOfDay) ?? utcDay(todayKey)!;
  const asOfMs = asOfStart.getTime() + 86_400_000; // inclusive through end of asOfDay in UTC+3

  const funnels = metaFunnelsForFlow(flow);
  const syncResult = await ensureAdSpendSynced(funnels, { from: fromKey, to: toKey }, todayKey);
  const spendSummary = readStoredAdSpend(funnels, { from: fromKey, to: toKey });

  const flowId = flow === "all" ? null : flow;
  const flowCond = flowCondition(flowId);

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

  let rawTrials: {
    id: string;
    userId: string | null;
    amountCents: number;
    currency: string;
    refundedAt: Date | null;
    createdAt: Date;
  }[] = [];

  try {
    rawTrials = db
      .select({
        id: checkouts.id,
        userId: checkouts.userId,
        amountCents: checkouts.amountCents,
        currency: checkouts.currency,
        refundedAt: checkouts.refundedAt,
        createdAt: checkouts.createdAt,
      })
      .from(checkouts)
      .where(and(...checkoutFilters))
      .all();
  } catch {
    // Fallback before the checkouts.refunded_at column migration has been applied.
    rawTrials = db
      .select({
        id: checkouts.id,
        userId: checkouts.userId,
        amountCents: checkouts.amountCents,
        currency: checkouts.currency,
        createdAt: checkouts.createdAt,
      })
      .from(checkouts)
      .where(and(...checkoutFilters))
      .all()
      .map((r) => ({ ...r, refundedAt: null }));
  }

  const trials: PredictsTrialInput[] = rawTrials.map((r) => ({
    id: r.id,
    userId: r.userId,
    day: dayKey(r.createdAt),
    createdAtMs: r.createdAt.getTime(),
    amountCents: r.amountCents,
    currency: r.currency,
    refunded: r.refundedAt != null,
  }));

  const trialIds = trials.map((t) => t.id);
  const userIds = [...new Set(trials.map((t) => t.userId).filter((id): id is string => Boolean(id)))];

  const allUserTrials: PredictsUserTrialRef[] = [];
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

  const upsells: PredictsUpsellInput[] = [];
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

  const subIdToCheckoutId = new Map<string, string>();
  for (let i = 0; i < trialIds.length; i += ID_CHUNK) {
    const chunk = trialIds.slice(i, i + ID_CHUNK);
    const rows = db
      .select({ id: subscriptions.id, checkoutId: subscriptions.checkoutId })
      .from(subscriptions)
      .where(inArray(subscriptions.checkoutId, chunk))
      .all();
    for (const row of rows) {
      if (row.checkoutId) subIdToCheckoutId.set(row.id, row.checkoutId);
    }
  }

  const renewalMap = new Map<string, PredictsRenewalInput>();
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

  const { slices, skippedCurrencies } = buildPredictsDailySlices({
    trials,
    allUserTrials,
    upsells,
    renewals: [...renewalMap.values()],
    toUsdCents,
    asOfMs,
    trialDays: config.pricing.trialDays,
  });

  const mergedSkipped = [...new Set([...skippedCurrencies, ...spendSummary.skippedCurrencies])].sort();
  const nonReady = syncResult.statuses.filter((s) => s.status !== "ready");
  let metaStatusMessage: string | null = null;
  if (nonReady.length === syncResult.statuses.length && syncResult.statuses.length > 0) {
    if (nonReady.every((s) => s.status === "not-configured")) {
      metaStatusMessage = "Meta Ads не настроены для выбранной воронки — отображаются только данные из базы.";
    } else if (nonReady.some((s) => s.status === "invalid-scope")) {
      metaStatusMessage = "Проверьте область рекламных аккаунтов Meta в переменных окружения.";
    } else {
      metaStatusMessage = "Не удалось загрузить часть данных Meta Ads. Показан сохранённый в базе спенд.";
    }
  } else if (syncResult.incomplete || spendSummary.daysSynced < spendSummary.daysTotal) {
    metaStatusMessage = `Загружено ${spendSummary.daysSynced} из ${spendSummary.daysTotal} дн. спенда Meta. Нажмите «Обновить спенд», чтобы догрузить остаток.`;
  }

  return {
    slices,
    dailySpend: spendSummary.dailySpend,
    skippedCurrencies: mergedSkipped,
    usdPerEur: config.analytics.usdPerEur,
    usdPerJpy: config.analytics.usdPerJpy,
    trialDays: config.pricing.trialDays,
    asOfDay,
    rangeFrom: fromKey,
    rangeTo: toKey,
    flow,
    spendLastSyncedAt: spendSummary.lastSyncedAt,
    spendDaysSynced: spendSummary.daysSynced,
    spendDaysTotal: spendSummary.daysTotal,
    metaStatusMessage,
  };
}
