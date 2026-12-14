import { createHash } from "node:crypto";
import { z } from "zod";

const GRAPH_API = "https://graph.facebook.com/v24.0";
const DAY_MS = 86_400_000;
export const META_MAX_DAYS = 90;
const CACHE_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 64;
const MAX_PAGES = 20;
const MAX_CAMPAIGNS = 50;
const MAX_ACCOUNTS = 10;
const ID = /^\d{1,24}$/;

export const META_FUNNELS = ["/test", "/quiz"] as const;
type MetaFunnel = (typeof META_FUNNELS)[number];

type ReadyScope = {
  status: "ready";
  token: string;
  accountId: string; // Primary account ID (first sorted ID), retained for backward-compatibility
  accountIds: string[];
  campaignIds: string[] | null; // null means an explicitly dedicated account
};
export type MetaScope = ReadyScope | { status: "not-configured" | "invalid-scope" };
export type MetaDateRange = { from: string; to: string };
export type MetaWeekRange = MetaDateRange & { partial: boolean };
type MetaSpendWeek = MetaWeekRange & { spend: number };
export type MetaReport =
  | {
      status: "ready";
      currency: string;
      timeZone: string;
      spend: number;
      weeks: MetaSpendWeek[];
      /** Spend for every calendar day of the range, in the ad account's calendar. */
      days: { day: string; spend: number }[];
    }
  | { status: "not-configured" | "invalid-scope" | "invalid-range" | "unavailable" };

type Environment = Readonly<Record<string, string | undefined>>;

function readScope(env: Environment, suffix: "TEST" | "QUIZ", tokenName: string): MetaScope {
  const token = env[tokenName]?.trim();
  const rawAccounts = env[`META_AD_ACCOUNT_ID_${suffix}`]?.trim();
  const campaigns = env[`META_AD_CAMPAIGN_IDS_${suffix}`]?.trim();
  const dedicated = env[`META_AD_ACCOUNT_DEDICATED_${suffix}`]?.trim();
  if (!token || !rawAccounts) return { status: "not-configured" };

  const accountIds = [...new Set(
    rawAccounts
      .split(",")
      .map((id) => id.trim().replace(/^act_/, ""))
      .filter(Boolean)
  )].sort();

  const campaignIds = campaigns ? [...new Set(campaigns.split(",").map((id) => id.trim()))].sort() : null;
  if (
    accountIds.length === 0 ||
    accountIds.length > MAX_ACCOUNTS ||
    accountIds.some((id) => !ID.test(id)) ||
    (dedicated && dedicated !== "true" && dedicated !== "false") ||
    (campaignIds && (dedicated === "true" || campaignIds.length > MAX_CAMPAIGNS || campaignIds.some((id) => !ID.test(id))))
  ) {
    return { status: "invalid-scope" };
  }
  if (!campaignIds && dedicated !== "true") return { status: "not-configured" };
  return { status: "ready", token, accountId: accountIds[0], accountIds, campaignIds };
}

export function readMetaScopes(env: Environment): Record<MetaFunnel, MetaScope> {
  const test = readScope(env, "TEST", "META_ACCESS_TOKEN_ZHENYA");
  const quiz = readScope(env, "QUIZ", "META_ACCESS_TOKEN_QUIZ");
  if (
    test.status === "ready" && quiz.status === "ready" &&
    test.accountIds.some((id) => quiz.accountIds.includes(id)) &&
    (!test.campaignIds || !quiz.campaignIds || test.campaignIds.some((id) => quiz.campaignIds?.includes(id)))
  ) {
    return { "/test": { status: "invalid-scope" }, "/quiz": { status: "invalid-scope" } };
  }
  return { "/test": test, "/quiz": quiz };
}

function dayKey(day: number) {
  return new Date(day).toISOString().slice(0, 10);
}

function dayNumber(key: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
  const day = Date.parse(`${key}T00:00:00Z`);
  return Number.isFinite(day) && dayKey(day) === key ? day : NaN;
}

export function isMetaDateRangeValid({ from, to }: MetaDateRange) {
  const days = (dayNumber(to) - dayNumber(from)) / DAY_MS + 1;
  return days >= 1 && days <= META_MAX_DAYS;
}

const amount = z.union([z.string().regex(/^\d+(?:\.\d+)?$/), z.number()])
  .transform(Number)
  .pipe(z.number().nonnegative());
const insightsPage = z.object({
  data: z.array(z.object({
    date_start: z.string(),
    spend: amount,
    account_currency: z.string().optional(),
    campaign_id: z.string().optional(),
  })),
  paging: z.object({
    next: z.string().optional(),
    cursors: z.object({ after: z.string().optional() }).optional(),
  }).optional(),
});
const accountSchema = z.object({ currency: z.string().regex(/^[A-Z]{3}$/), timezone_name: z.string().min(1) });

/** Inclusive calendar ranges, newest first. UTC here is just for date-key arithmetic. */
export function metaWeekRanges(range: MetaDateRange): MetaWeekRange[] {
  if (!isMetaDateRangeValid(range)) return [];
  const weeks: MetaWeekRange[] = [];
  const end = dayNumber(range.to);
  for (let start = dayNumber(range.from); start <= end;) {
    const weekday = (new Date(start).getUTCDay() + 6) % 7;
    const stop = Math.min(end, start + (6 - weekday) * DAY_MS);
    weeks.unshift({ from: dayKey(start), to: dayKey(stop), partial: stop - start !== 6 * DAY_MS });
    start = stop + DAY_MS;
  }
  return weeks;
}

/** Every day key of an inclusive range, oldest first. */
export function metaDayKeys(range: MetaDateRange): string[] {
  if (!isMetaDateRangeValid(range)) return [];
  const keys: string[] = [];
  for (let day = dayNumber(range.from), end = dayNumber(range.to); day <= end; day += DAY_MS) keys.push(dayKey(day));
  return keys;
}

/** Stretch a short range backwards so a trend has enough days to read. */
export function widenMetaRange(range: MetaDateRange, minDays = 7): MetaDateRange {
  const from = dayNumber(range.from);
  const to = dayNumber(range.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || (to - from) / DAY_MS + 1 >= minDays) return range;
  return { from: dayKey(to - (minDays - 1) * DAY_MS), to: range.to };
}

async function fetchReport(scope: ReadyScope, range: MetaDateRange, fetcher: typeof fetch) {
  const signal = AbortSignal.timeout(10_000);
  const getJSON = async (url: string) => {
    const response = await fetcher(url, {
      headers: { Authorization: `Bearer ${scope.token}` },
      cache: "no-store",
      redirect: "error",
      signal,
    });
    if (!response.ok) throw new Error("Meta Insights request failed");
    return response.json();
  };

  const accounts = await Promise.all(
    scope.accountIds.map(async (accountId) => {
      const accountUrl = `${GRAPH_API}/act_${accountId}`;
      const account = accountSchema.parse(await getJSON(`${accountUrl}?fields=currency,timezone_name`));
      new Intl.DateTimeFormat("en", { timeZone: account.timezone_name }); // Reject invalid timezone identifiers.
      return { accountId, accountUrl, currency: account.currency, timeZone: account.timezone_name };
    })
  );

  const primaryCurrency = accounts[0].currency;
  const primaryTimeZone = accounts[0].timeZone;
  for (const acc of accounts) {
    if (acc.currency !== primaryCurrency) {
      throw new Error("Mismatched account currency across Meta ad accounts");
    }
    if (acc.timeZone !== primaryTimeZone) {
      throw new Error("Mismatched account timezone across Meta ad accounts");
    }
  }

  const query = new URLSearchParams({
    fields: ["date_start", "spend", "account_currency", ...(scope.campaignIds ? ["campaign_id"] : [])].join(","),
    level: scope.campaignIds ? "campaign" : "account",
    time_range: JSON.stringify({ since: range.from, until: range.to }),
    time_increment: "1",
    limit: "500",
  });
  const campaignIds = scope.campaignIds && new Set(scope.campaignIds);
  if (scope.campaignIds) {
    query.set("filtering", JSON.stringify([{ field: "campaign.id", operator: "IN", value: scope.campaignIds }]));
  }

  const days = new Map<string, number>();
  const seenRows = new Set<string>();

  await Promise.all(
    accounts.map(async ({ accountId, accountUrl }) => {
      const accountQuery = new URLSearchParams(query);
      const seenCursors = new Set<string>();
      for (let page = 1; ; page++) {
        const { data, paging } = insightsPage.parse(await getJSON(`${accountUrl}/insights?${accountQuery}`));
        for (const row of data) {
          const key = row.date_start;
          if (
            !Number.isFinite(dayNumber(key)) || key < range.from || key > range.to ||
            (row.account_currency && row.account_currency !== primaryCurrency) ||
            (campaignIds && (!row.campaign_id || !campaignIds.has(row.campaign_id)))
          ) {
            throw new Error("Unexpected Meta Insights row scope");
          }
          const identity = `${accountId}/${key}/${row.campaign_id ?? ""}`;
          if (seenRows.has(identity)) throw new Error("Duplicate Meta Insights row");
          seenRows.add(identity);
          days.set(key, (days.get(key) ?? 0) + row.spend);
        }
        if (!paging?.next) break;
        const after = paging.cursors?.after;
        if (page >= MAX_PAGES || !after || seenCursors.has(after)) throw new Error("Incomplete Meta Insights pagination");
        seenCursors.add(after);
        // Do not follow an upstream pagination URL with the bearer credential attached.
        accountQuery.set("after", after);
      }
    })
  );

  const weeks = metaWeekRanges(range).map((week): MetaSpendWeek => {
    let spend = 0;
    for (let day = dayNumber(week.from), end = dayNumber(week.to); day <= end; day += DAY_MS) {
      spend += days.get(dayKey(day)) ?? 0;
    }
    return { ...week, spend: Math.round(spend * 100) / 100 };
  });
  return {
    status: "ready" as const,
    currency: primaryCurrency,
    timeZone: primaryTimeZone,
    spend: Math.round(weeks.reduce((sum, week) => sum + week.spend, 0) * 100) / 100,
    weeks,
    days: metaDayKeys(range).map((day) => ({ day, spend: Math.round((days.get(day) ?? 0) * 100) / 100 })),
  };
}

/** Fetch only from a server component. Cache complete, normalized reports, never errors or upstream URLs. */
export function createMetaInsightsLoader(fetcher: typeof fetch = fetch) {
  const cache = new Map<string, { expires: number; report: Awaited<ReturnType<typeof fetchReport>> }>();
  const inflight = new Map<string, Promise<MetaReport>>();
  return async (scope: MetaScope, range: MetaDateRange): Promise<MetaReport> => {
    if (scope.status !== "ready") return { status: scope.status };
    if (!isMetaDateRangeValid(range)) return { status: "invalid-range" };
    const tokenId = createHash("sha256").update(scope.token).digest("hex");
    const key = JSON.stringify([tokenId, scope.accountIds, scope.campaignIds, range.from, range.to]);
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) return cached.report;
    const pending = inflight.get(key);
    if (pending) return pending;
    const run = (async (): Promise<MetaReport> => {
      try {
        const report = await fetchReport(scope, range, fetcher);
        cache.delete(key);
        if (cache.size >= MAX_CACHE_ENTRIES) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
        }
        cache.set(key, { expires: Date.now() + CACHE_MS, report });
        return report;
      } catch {
        return { status: "unavailable" };
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, run);
    return run;
  };
}

/** One loader for the revenue page, so profit and the Meta section share a cache. */
export const loadSharedMetaReport = createMetaInsightsLoader();
