import "server-only";
import { and, eq, gt, gte, inArray, lte, min } from "drizzle-orm";
import { db } from "@/db";
import { adSpendDaily, checkouts } from "@/db/schema";
import { minorPerMajor } from "./format";
import { dayKey, toUsdCents } from "./funnel";
import {
  loadSharedMetaReport,
  META_FUNNELS,
  META_MAX_DAYS,
  readMetaScopes,
  type MetaDateRange,
} from "./meta-insights";
import {
  addDaysKey,
  enumerateDays,
  splitDateRangeIntoChunks,
  type PredictsDailySpend,
} from "./predicts-metrics";

export type MetaFunnel = (typeof META_FUNNELS)[number];

const RECENT_STALE_DAYS = 3;
const RECENT_STALE_MS = 30 * 60_000;
const MAX_CHUNKS_PER_PAGE_LOAD = 4;
const CRON_RECENT_DAYS = 7;

export type SyncChunkResult = {
  funnel: MetaFunnel;
  syncedDays: number;
  status: "ready" | "not-configured" | "invalid-scope" | "invalid-range" | "unavailable";
};

function upsertSpendDays(
  funnel: MetaFunnel,
  currency: string,
  timeZone: string,
  days: { day: string; spend: number }[],
) {
  const syncedAt = new Date();
  const factor = minorPerMajor(currency);
  db.transaction((tx) => {
    for (const row of days) {
      const spendMinor = Math.round(row.spend * factor);
      const spendUsdCents = toUsdCents(spendMinor, currency);
      tx.insert(adSpendDaily)
        .values({
          id: `${funnel}:${row.day}`,
          funnel,
          day: row.day,
          currency,
          spendMinor,
          spendUsdCents,
          timeZone,
          syncedAt,
        })
        .onConflictDoUpdate({
          target: adSpendDaily.id,
          set: {
            currency,
            spendMinor,
            spendUsdCents,
            timeZone,
            syncedAt,
          },
        })
        .run();
    }
  });
}

/** Fetches Meta Ads spend in <=90-day chunks and persists every day into `ad_spend_daily`. */
export async function syncMetaSpendRange(
  funnel: MetaFunnel,
  range: MetaDateRange,
  maxChunks = 12,
): Promise<SyncChunkResult> {
  const scope = readMetaScopes(process.env)[funnel];
  if (scope.status !== "ready") return { funnel, syncedDays: 0, status: scope.status };

  const chunks = splitDateRangeIntoChunks(range.from, range.to, META_MAX_DAYS).slice(-maxChunks);
  if (!chunks.length) return { funnel, syncedDays: 0, status: "invalid-range" };

  let syncedDays = 0;
  let lastStatus: SyncChunkResult["status"] = "ready";
  for (const chunk of chunks) {
    const report = await loadSharedMetaReport(scope, chunk);
    if (report.status !== "ready") {
      lastStatus = report.status;
      continue;
    }
    upsertSpendDays(funnel, report.currency, report.timeZone, report.days);
    syncedDays += report.days.length;
  }
  return { funnel, syncedDays, status: syncedDays > 0 ? "ready" : lastStatus };
}

/** Groups sorted YYYY-MM-DD days into minimal contiguous ranges for syncing. */
function collapseDayRanges(days: string[]): MetaDateRange[] {
  if (!days.length) return [];
  const sorted = [...new Set(days)].sort();
  const ranges: MetaDateRange[] = [];
  let start = sorted[0]!;
  let prev = start;
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]!;
    if (cur === addDaysKey(prev, 1)) {
      prev = cur;
    } else {
      ranges.push({ from: start, to: prev });
      start = cur;
      prev = cur;
    }
  }
  ranges.push({ from: start, to: prev });
  return ranges;
}

/**
 * Ensures missing days and stale recent days (last 3 days older than 30 min) are synced into DB.
 * Caps API work per page render so long historical ranges stay responsive.
 */
export async function ensureAdSpendSynced(
  funnels: MetaFunnel[],
  range: MetaDateRange,
  todayKey: string,
): Promise<{ statuses: SyncChunkResult[]; incomplete: boolean }> {
  const scopes = readMetaScopes(process.env);
  const statuses: SyncChunkResult[] = [];
  let incomplete = false;
  const staleCutoffMs = Date.now() - RECENT_STALE_MS;
  const recentThreshold = addDaysKey(todayKey, -(RECENT_STALE_DAYS - 1));
  const cappedTo = range.to > todayKey ? todayKey : range.to;
  if (range.from > cappedTo) return { statuses, incomplete: false };

  const allDays = enumerateDays(range.from, cappedTo);

  for (const funnel of funnels) {
    const scope = scopes[funnel];
    if (scope.status !== "ready") {
      statuses.push({ funnel, syncedDays: 0, status: scope.status });
      continue;
    }

    let existing: { day: string; syncedAt: Date }[] = [];
    try {
      existing = db
        .select({ day: adSpendDaily.day, syncedAt: adSpendDaily.syncedAt })
        .from(adSpendDaily)
        .where(
          and(
            eq(adSpendDaily.funnel, funnel),
            gte(adSpendDaily.day, range.from),
            lte(adSpendDaily.day, cappedTo),
          ),
        )
        .all();
    } catch {
      statuses.push({ funnel, syncedDays: 0, status: "unavailable" });
      incomplete = true;
      continue;
    }

    const syncedAtByDay = new Map(existing.map((r) => [r.day, r.syncedAt.getTime()]));
    const needSync = allDays.filter((day) => {
      const ts = syncedAtByDay.get(day);
      if (ts === undefined) return true;
      return day >= recentThreshold && ts < staleCutoffMs;
    });

    if (!needSync.length) {
      statuses.push({ funnel, syncedDays: 0, status: "ready" });
      continue;
    }

    const collapsed = collapseDayRanges(needSync);
    const chunks = collapsed.flatMap((r) => splitDateRangeIntoChunks(r.from, r.to, META_MAX_DAYS));
    const toFetch = chunks.slice(-MAX_CHUNKS_PER_PAGE_LOAD);
    if (chunks.length > toFetch.length) incomplete = true;

    let syncedDays = 0;
    let lastStatus: SyncChunkResult["status"] = "ready";
    for (const chunk of toFetch) {
      const report = await loadSharedMetaReport(scope, chunk);
      if (report.status !== "ready") {
        lastStatus = report.status;
        incomplete = true;
        continue;
      }
      upsertSpendDays(funnel, report.currency, report.timeZone, report.days);
      syncedDays += report.days.length;
    }
    statuses.push({ funnel, syncedDays, status: syncedDays > 0 ? "ready" : lastStatus });
  }

  return { statuses, incomplete };
}

export type StoredSpendSummary = {
  dailySpend: PredictsDailySpend[];
  daysSynced: number;
  daysTotal: number;
  lastSyncedAt: string | null;
  skippedCurrencies: string[];
};

/** Reads persisted daily spend summed across the requested funnels. */
export function readStoredAdSpend(funnels: MetaFunnel[], range: MetaDateRange): StoredSpendSummary {
  const daysTotal = enumerateDays(range.from, range.to).length;
  if (!funnels.length || !daysTotal) {
    return { dailySpend: [], daysSynced: 0, daysTotal, lastSyncedAt: null, skippedCurrencies: [] };
  }

  let rows: {
    funnel: string;
    day: string;
    currency: string;
    spendMinor: number;
    spendUsdCents: number | null;
    syncedAt: Date;
  }[] = [];
  try {
    rows = db
      .select({
        funnel: adSpendDaily.funnel,
        day: adSpendDaily.day,
        currency: adSpendDaily.currency,
        spendMinor: adSpendDaily.spendMinor,
        spendUsdCents: adSpendDaily.spendUsdCents,
        syncedAt: adSpendDaily.syncedAt,
      })
      .from(adSpendDaily)
      .where(
        and(
          inArray(adSpendDaily.funnel, funnels),
          gte(adSpendDaily.day, range.from),
          lte(adSpendDaily.day, range.to),
        ),
      )
      .all();
  } catch {
    return { dailySpend: [], daysSynced: 0, daysTotal, lastSyncedAt: null, skippedCurrencies: [] };
  }

  const byDay = new Map<string, { usdCents: number | null; funnelsSeen: number }>();
  const skipped = new Set<string>();
  let lastSyncedMs = 0;

  for (const row of rows) {
    const ts = row.syncedAt.getTime();
    if (ts > lastSyncedMs) lastSyncedMs = ts;
    const usd = toUsdCents(row.spendMinor, row.currency) ?? row.spendUsdCents;
    if (usd === null) skipped.add(row.currency.toUpperCase());

    const cur = byDay.get(row.day);
    if (!cur) {
      byDay.set(row.day, { usdCents: usd, funnelsSeen: 1 });
    } else {
      cur.funnelsSeen += 1;
      cur.usdCents = cur.usdCents === null && usd === null ? null : (cur.usdCents ?? 0) + (usd ?? 0);
    }
  }

  const dailySpend: PredictsDailySpend[] = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, val]) => ({ day, usdCents: val.usdCents }));

  return {
    dailySpend,
    daysSynced: dailySpend.length,
    daysTotal,
    lastSyncedAt: lastSyncedMs > 0 ? new Date(lastSyncedMs).toISOString() : null,
    skippedCurrencies: [...skipped].sort(),
  };
}

/**
 * Scheduled cron job: refreshes the last 7 days of Meta spend and backfills up to one
 * missing <=90-day historical chunk per funnel so cohorts >90 days stay populated.
 */
export async function syncRecentMetaSpend(now = new Date()) {
  const scopes = readMetaScopes(process.env);
  const todayKey = dayKey(now);
  const recentFrom = addDaysKey(todayKey, -(CRON_RECENT_DAYS - 1));

  let earliestDay: string | null = null;
  try {
    const row = db
      .select({ at: min(checkouts.createdAt) })
      .from(checkouts)
      .where(and(inArray(checkouts.status, ["paid", "fulfilled"]), gt(checkouts.amountCents, 0)))
      .all()[0];
    if (row?.at) earliestDay = dayKey(row.at instanceof Date ? row.at : new Date(row.at));
  } catch {
    earliestDay = null;
  }

  const results: Record<string, { recentDays: number; backfillDays: number; status: string }> = {};

  for (const funnel of META_FUNNELS) {
    const scope = scopes[funnel];
    if (scope.status !== "ready") {
      results[funnel] = { recentDays: 0, backfillDays: 0, status: scope.status };
      continue;
    }

    try {
      const recent = await syncMetaSpendRange(funnel, { from: recentFrom, to: todayKey }, 1);
      let backfillDays = 0;

      if (earliestDay && earliestDay < recentFrom) {
        const existingRows = db
          .select({ day: adSpendDaily.day })
          .from(adSpendDaily)
          .where(
            and(
              eq(adSpendDaily.funnel, funnel),
              gte(adSpendDaily.day, earliestDay),
              lte(adSpendDaily.day, addDaysKey(recentFrom, -1)),
            ),
          )
          .all();
        const have = new Set(existingRows.map((r) => r.day));
        const missing = enumerateDays(earliestDay, addDaysKey(recentFrom, -1)).filter((d) => !have.has(d));
        if (missing.length) {
          const newestGap = collapseDayRanges(missing).at(-1)!;
          const newestChunk = splitDateRangeIntoChunks(newestGap.from, newestGap.to, META_MAX_DAYS).at(-1)!;
          const bf = await syncMetaSpendRange(funnel, newestChunk, 1);
          backfillDays = bf.syncedDays;
        }
      }

      results[funnel] = { recentDays: recent.syncedDays, backfillDays, status: recent.status };
    } catch (err) {
      console.error("[ad-spend-store] cron sync failed", funnel, err);
      results[funnel] = { recentDays: 0, backfillDays: 0, status: "unavailable" };
    }
  }

  return results;
}
