import { createHash } from "node:crypto";
import { z } from "zod";

const GRAPH_API = "https://graph.facebook.com/v24.0";
const WEBSITE_PURCHASE = "offsite_conversion.fb_pixel_purchase";
const DAY_MS = 86_400_000;
export const META_MAX_DAYS = 90;
const CACHE_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 64;
const MAX_PAGES = 20;
const MAX_CAMPAIGNS = 50;
const ID = /^\d{1,24}$/;

export const META_FUNNELS = ["/test", "/quiz"] as const;
type MetaFunnel = (typeof META_FUNNELS)[number];

type ReadyScope = {
  status: "ready";
  token: string;
  accountId: string;
  campaignIds: string[] | null; // null means an explicitly dedicated account
};
export type MetaScope = ReadyScope | { status: "not-configured" | "invalid-scope" };
export type MetaDateRange = { from: string; to: string };
export type MetaMetrics = {
  spend: number;
  purchases: number | null;
  purchaseValue: number | null;
  cpa: number | null;
  roas: number | null;
};
type MetaWeek = MetaMetrics & MetaDateRange & { partial: boolean };
export type MetaReport =
  | {
      status: "ready";
      currency: string;
      timeZone: string;
      hasActivity: boolean;
      total: MetaMetrics;
      weeks: MetaWeek[];
    }
  | { status: "not-configured" | "invalid-scope" | "invalid-range" | "unavailable" };

type Environment = Readonly<Record<string, string | undefined>>;

function readScope(env: Environment, suffix: "TEST" | "QUIZ", tokenName: string): MetaScope {
  const token = env[tokenName]?.trim();
  const accountId = env[`META_AD_ACCOUNT_ID_${suffix}`]?.trim().replace(/^act_/, "");
  const campaigns = env[`META_AD_CAMPAIGN_IDS_${suffix}`]?.trim();
  const dedicated = env[`META_AD_ACCOUNT_DEDICATED_${suffix}`]?.trim();
  if (!token || !accountId) return { status: "not-configured" };

  const campaignIds = campaigns ? [...new Set(campaigns.split(",").map((id) => id.trim()))].sort() : null;
  if (
    !ID.test(accountId) ||
    (dedicated && dedicated !== "true" && dedicated !== "false") ||
    (campaignIds && (dedicated === "true" || campaignIds.length > MAX_CAMPAIGNS || campaignIds.some((id) => !ID.test(id))))
  ) {
    return { status: "invalid-scope" };
  }
  if (!campaignIds && dedicated !== "true") return { status: "not-configured" };
  return { status: "ready", token, accountId, campaignIds };
}

export function readMetaScopes(env: Environment): Record<MetaFunnel, MetaScope> {
  const test = readScope(env, "TEST", "META_ACCESS_TOKEN_ZHENYA");
  const quiz = readScope(env, "QUIZ", "META_ACCESS_TOKEN_QUIZ");
  if (
    test.status === "ready" && quiz.status === "ready" && test.accountId === quiz.accountId &&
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
const action = z.object({ action_type: z.string(), value: z.unknown() });
const insightsPage = z.object({
  data: z.array(z.object({
    date_start: z.string(),
    spend: amount,
    account_currency: z.string().optional(),
    campaign_id: z.string().optional(),
    actions: z.array(action).optional(),
    action_values: z.array(action).optional(),
  })),
  paging: z.object({
    next: z.string().optional(),
    cursors: z.object({ after: z.string().optional() }).optional(),
  }).optional(),
});
const accountSchema = z.object({ currency: z.string().regex(/^[A-Z]{3}$/), timezone_name: z.string().min(1) });
type Totals = Omit<MetaMetrics, "cpa" | "roas">;

function purchaseAmount(actions: z.infer<typeof action>[] | undefined) {
  const matches = actions?.filter((entry) => entry.action_type === WEBSITE_PURCHASE) ?? [];
  if (matches.length > 1) throw new Error("Unexpected duplicate purchase action");
  return matches[0] ? amount.parse(matches[0].value) : undefined;
}

function addNullable(left: number | null, right: number | null) {
  return left === null || right === null ? null : left + right;
}

function add(target: Totals, item: Totals) {
  target.spend += item.spend;
  target.purchases = addNullable(target.purchases, item.purchases);
  target.purchaseValue = addNullable(target.purchaseValue, item.purchaseValue);
}

function metrics(totals: Totals): MetaMetrics {
  const { spend, purchases, purchaseValue } = totals;
  return {
    ...totals,
    cpa: purchases !== null && purchases > 0 ? spend / purchases : null,
    roas: purchaseValue !== null && spend > 0 ? purchaseValue / spend : null,
  };
}

const emptyTotals = (): Totals => ({ spend: 0, purchases: 0, purchaseValue: 0 });

async function fetchReport(scope: ReadyScope, range: MetaDateRange, fetcher: typeof fetch) {
  const signal = AbortSignal.timeout(7_000);
  const accountUrl = `${GRAPH_API}/act_${scope.accountId}`;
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
  const account = accountSchema.parse(await getJSON(`${accountUrl}?fields=currency,timezone_name`));
  const timeZone = account.timezone_name;
  new Intl.DateTimeFormat("en", { timeZone }); // Reject invalid timezone identifiers.

  const query = new URLSearchParams({
    fields: ["date_start", "spend", "account_currency", "actions", "action_values", ...(scope.campaignIds ? ["campaign_id"] : [])].join(","),
    level: scope.campaignIds ? "campaign" : "account",
    time_range: JSON.stringify({ since: range.from, until: range.to }),
    time_increment: "1",
    action_report_time: "impression",
    use_unified_attribution_setting: "true",
    limit: "500",
  });
  const campaignIds = scope.campaignIds && new Set(scope.campaignIds);
  if (scope.campaignIds) {
    query.set("filtering", JSON.stringify([{ field: "campaign.id", operator: "IN", value: scope.campaignIds }]));
  }

  const days = new Map<string, Totals>();
  const seenRows = new Set<string>();
  const seenCursors = new Set<string>();
  for (let page = 1; ; page++) {
    const { data, paging } = insightsPage.parse(await getJSON(`${accountUrl}/insights?${query}`));
    for (const row of data) {
      const key = row.date_start;
      if (
        !Number.isFinite(dayNumber(key)) || key < range.from || key > range.to ||
        (row.account_currency && row.account_currency !== account.currency) ||
        (campaignIds && (!row.campaign_id || !campaignIds.has(row.campaign_id)))
      ) {
        throw new Error("Unexpected Meta Insights row scope");
      }
      const identity = `${key}/${row.campaign_id ?? ""}`;
      if (seenRows.has(identity)) throw new Error("Duplicate Meta Insights row");
      seenRows.add(identity);
      const count = purchaseAmount(row.actions);
      const value = purchaseAmount(row.action_values);
      const day = days.get(key) ?? emptyTotals();
      add(day, {
        spend: row.spend,
        // Meta omits the action when there are no purchases. If the other field
        // reports activity, a missing counterpart is unknown, not zero.
        purchases: count ?? ((value ?? 0) > 0 ? null : 0),
        purchaseValue: value ?? ((count ?? 0) > 0 ? null : 0),
      });
      days.set(key, day);
    }
    if (!paging?.next) break;
    const after = paging.cursors?.after;
    if (page >= MAX_PAGES || !after || seenCursors.has(after)) throw new Error("Incomplete Meta Insights pagination");
    seenCursors.add(after);
    // Do not follow an upstream pagination URL with the bearer credential attached.
    query.set("after", after);
  }

  const total = emptyTotals();
  const weeks: MetaWeek[] = [];
  const end = dayNumber(range.to);
  for (let start = dayNumber(range.from); start <= end;) {
    const weekday = (new Date(start).getUTCDay() + 6) % 7;
    const stop = Math.min(end, start + (6 - weekday) * DAY_MS);
    const week = emptyTotals();
    for (let day = start; day <= stop; day += DAY_MS) {
      const daily = days.get(dayKey(day));
      if (daily) add(week, daily);
    }
    add(total, week);
    weeks.unshift({ ...metrics(week), from: dayKey(start), to: dayKey(stop), partial: stop - start !== 6 * DAY_MS });
    start = stop + DAY_MS;
  }
  return {
    status: "ready" as const,
    currency: account.currency,
    timeZone,
    hasActivity: total.spend !== 0 || total.purchases !== 0 || total.purchaseValue !== 0,
    total: metrics(total),
    weeks,
  };
}

/** Fetch only from a server component. Cache complete, normalized reports, never errors or upstream URLs. */
export function createMetaInsightsLoader(fetcher: typeof fetch = fetch) {
  const cache = new Map<string, { expires: number; report: Awaited<ReturnType<typeof fetchReport>> }>();
  return async (scope: MetaScope, range: MetaDateRange): Promise<MetaReport> => {
    if (scope.status !== "ready") return { status: scope.status };
    if (!isMetaDateRangeValid(range)) return { status: "invalid-range" };
    const tokenId = createHash("sha256").update(scope.token).digest("hex");
    const key = JSON.stringify([tokenId, scope.accountId, scope.campaignIds, range.from, range.to]);
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) return cached.report;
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
    }
  };
}
