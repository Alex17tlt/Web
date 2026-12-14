import assert from "node:assert/strict";
import { test } from "node:test";
import { createMetaInsightsLoader, isMetaDateRangeValid, readMetaScopes } from "../src/lib/meta-insights.ts";

const range = { from: "2026-11-29", to: "2026-12-01" }; // Sunday through Tuesday
const account = { currency: "USD", timezone_name: "America/New_York" };
const testEnv = {
  META_ACCESS_TOKEN_ZHENYA: "dummy-test-token",
  META_AD_ACCOUNT_ID_TEST: "act_123",
  META_AD_CAMPAIGN_IDS_TEST: "789,1234,789",
};
const quizEnv = {
  META_ACCESS_TOKEN_QUIZ: "dummy-quiz-token",
  META_AD_ACCOUNT_ID_QUIZ: "123",
  META_AD_CAMPAIGN_IDS_QUIZ: "999",
};
const testScope = readMetaScopes(testEnv)["/test"];

const row = (day, spend, extra = {}) => ({ date_start: day, spend: String(spend), campaign_id: "789", ...extra });

function mockMeta(...pages) {
  const calls = [];
  const load = createMetaInsightsLoader(async (url, options) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, options });
    if (!parsed.pathname.endsWith("/insights")) return Response.json(account);
    const page = pages.shift();
    if (page instanceof Error) throw page;
    return page instanceof Response ? page : Response.json(page);
  });
  return { load, calls };
}

test("resolves isolated scopes, including separate campaigns on one account", () => {
  assert.deepEqual(readMetaScopes(testEnv)["/quiz"], { status: "not-configured" });
  assert.deepEqual(testScope, {
    status: "ready", token: "dummy-test-token", accountId: "123", accountIds: ["123"], campaignIds: ["1234", "789"],
  });
  assert.equal(readMetaScopes({ ...testEnv, ...quizEnv })["/quiz"].status, "ready");
  assert.deepEqual(readMetaScopes({ ...testEnv, ...quizEnv, META_AD_CAMPAIGN_IDS_QUIZ: "789,999" }), {
    "/test": { status: "invalid-scope" }, "/quiz": { status: "invalid-scope" },
  });
  assert.deepEqual(readMetaScopes({ ...testEnv, ...quizEnv, META_AD_CAMPAIGN_IDS_TEST: "", META_AD_ACCOUNT_DEDICATED_TEST: "true" }), {
    "/test": { status: "invalid-scope" }, "/quiz": { status: "invalid-scope" },
  });
  assert.equal(readMetaScopes({ ...testEnv, META_AD_CAMPAIGN_IDS_TEST: "bad" })["/test"].status, "invalid-scope");
});

test("supports multiple ad accounts per funnel and rejects >10 accounts or invalid IDs", () => {
  const multiEnv = {
    ...testEnv,
    META_AD_ACCOUNT_ID_TEST: "act_1088021524238624, 1853749862494864, act_1088021524238624",
  };
  const scope = readMetaScopes(multiEnv)["/test"];
  assert.equal(scope.status, "ready");
  assert.deepEqual(scope.accountIds, ["1088021524238624", "1853749862494864"]);
  assert.equal(scope.accountId, "1088021524238624");

  assert.equal(readMetaScopes({ ...testEnv, META_AD_ACCOUNT_ID_TEST: "123,bad_id" })["/test"].status, "invalid-scope");
  const eleven = Array.from({ length: 11 }, (_, i) => String(100 + i)).join(",");
  assert.equal(readMetaScopes({ ...testEnv, META_AD_ACCOUNT_ID_TEST: eleven })["/test"].status, "invalid-scope");
});

test("requests only scoped daily spend, paginates safely, and sums by week", async () => {
  const { load, calls } = mockMeta(
    {
      data: [row("2026-11-29", 120)],
      paging: { next: "https://untrusted.invalid/never-follow", cursors: { after: "fixture-cursor" } },
    },
    { data: [row("2026-11-30", 10), row("2026-12-01", 30)] },
  );
  const report = await load(testScope, range);
  assert.equal(report.status, "ready");
  assert.equal(report.currency, "USD");
  assert.equal(report.timeZone, "America/New_York");
  assert.equal(report.spend, 160);
  assert.deepEqual(report.weeks, [
    { from: "2026-11-30", to: "2026-12-01", partial: true, spend: 40 },
    { from: "2026-11-29", to: "2026-11-29", partial: true, spend: 120 },
  ]);
  assert.equal(calls.length, 3);
  for (const { url, options } of calls) {
    assert.equal(url.origin, "https://graph.facebook.com");
    assert.match(url.pathname, /^\/v\d+\.0\/act_123/);
    assert.equal(url.href.includes("dummy-test-token"), false);
    assert.equal(options.headers.Authorization, "Bearer dummy-test-token");
    assert.equal(options.redirect, "error");
    assert.equal(options.signal, calls[0].options.signal);
  }
  const query = calls[1].url.searchParams;
  assert.equal(query.get("time_increment"), "1");
  assert.equal(query.get("fields"), "date_start,spend,account_currency,campaign_id");
  assert.equal(query.has("action_report_time"), false);
  assert.equal(query.has("use_unified_attribution_setting"), false);
  assert.deepEqual(JSON.parse(query.get("time_range")), { since: range.from, until: range.to });
  assert.deepEqual(JSON.parse(query.get("filtering")), [{ field: "campaign.id", operator: "IN", value: ["1234", "789"] }]);
  assert.equal(calls[2].url.searchParams.get("after"), "fixture-cursor");
  assert.equal(await load(testScope, range), report);
  assert.equal(calls.length, 3);
});

test("a dedicated account uses only account-level data; no successful numbers are invented", async () => {
  const scope = readMetaScopes({ ...testEnv, META_AD_CAMPAIGN_IDS_TEST: "", META_AD_ACCOUNT_DEDICATED_TEST: "true" })["/test"];
  const { load, calls } = mockMeta({ data: [] });
  const report = await load(scope, range);
  assert.equal(calls[1].url.searchParams.get("level"), "account");
  assert.equal(calls[1].url.searchParams.get("filtering"), null);
  assert.equal(report.status, "ready");
  assert.equal(report.spend, 0);
  assert.deepEqual(report.weeks.map(({ spend }) => spend), [0, 0]);
});

test("rejects incomplete or mis-scoped upstream data and does not cache failures", async () => {
  const { load } = mockMeta(
    new Response("token details should not be exposed", { status: 401 }),
    new DOMException("offline timeout fixture", "TimeoutError"),
    { data: [row("2026-11-29", 10, { campaign_id: "999" })] },
    { data: [row("2026-11-29", 10, { account_currency: "EUR" })] },
    { data: [row("2026-11-29", 10)], paging: { next: "https://untrusted.invalid/missing-cursor" } },
    { data: [row("2026-11-29", 10)] },
  );
  for (let i = 0; i < 5; i++) assert.deepEqual(await load(testScope, range), { status: "unavailable" });
  assert.equal((await load(testScope, range)).status, "ready");
});

test("date bounds are inclusive and invalid ranges or scopes never make a request", async () => {
  const { load, calls } = mockMeta();
  assert.equal(isMetaDateRangeValid({ from: "2026-01-01", to: "2026-03-31" }), true);
  assert.equal(isMetaDateRangeValid({ from: "2026-01-01", to: "2026-04-01" }), false);
  assert.equal(isMetaDateRangeValid({ from: "2026-02-30", to: "2026-03-01" }), false);
  assert.deepEqual(await load(testScope, { from: range.to, to: range.from }), { status: "invalid-range" });
  assert.deepEqual(await load({ status: "not-configured" }, range), { status: "not-configured" });
  assert.equal(calls.length, 0);
});

test("aggregates daily spend across multiple ad accounts for the same funnel", async () => {
  const multiScope = readMetaScopes({
    ...testEnv,
    META_AD_ACCOUNT_ID_TEST: "123, 456",
    META_AD_CAMPAIGN_IDS_TEST: "",
    META_AD_ACCOUNT_DEDICATED_TEST: "true",
  })["/test"];

  const calls = [];
  const load = createMetaInsightsLoader(async (url, options) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, options });
    if (!parsed.pathname.endsWith("/insights")) {
      return Response.json(account);
    }
    if (parsed.pathname.includes("/act_123/insights")) {
      return Response.json({
        data: [
          { date_start: "2026-11-29", spend: "50.00" },
          { date_start: "2026-11-30", spend: "25.00" },
        ],
      });
    }
    if (parsed.pathname.includes("/act_456/insights")) {
      return Response.json({
        data: [
          { date_start: "2026-11-29", spend: "30.00" },
          { date_start: "2026-12-01", spend: "45.00" },
        ],
      });
    }
    return Response.json({ data: [] });
  });

  const report = await load(multiScope, range);
  assert.equal(report.status, "ready");
  assert.equal(report.currency, "USD");
  assert.equal(report.timeZone, "America/New_York");
  assert.equal(report.spend, 150);
  assert.deepEqual(report.weeks, [
    { from: "2026-11-30", to: "2026-12-01", partial: true, spend: 70 },
    { from: "2026-11-29", to: "2026-11-29", partial: true, spend: 80 },
  ]);
});

test("rejects accounts with mismatched currency or timezone across multiple accounts", async () => {
  const multiScope = readMetaScopes({
    ...testEnv,
    META_AD_ACCOUNT_ID_TEST: "123, 456",
    META_AD_CAMPAIGN_IDS_TEST: "",
    META_AD_ACCOUNT_DEDICATED_TEST: "true",
  })["/test"];

  const loadCurrencyMismatch = createMetaInsightsLoader(async (url) => {
    const parsed = new URL(url);
    if (parsed.pathname.includes("/act_123")) {
      return Response.json({ currency: "USD", timezone_name: "America/New_York" });
    }
    return Response.json({ currency: "EUR", timezone_name: "America/New_York" });
  });
  assert.deepEqual(await loadCurrencyMismatch(multiScope, range), { status: "unavailable" });

  const loadTzMismatch = createMetaInsightsLoader(async (url) => {
    const parsed = new URL(url);
    if (parsed.pathname.includes("/act_123")) {
      return Response.json({ currency: "USD", timezone_name: "America/New_York" });
    }
    return Response.json({ currency: "USD", timezone_name: "Europe/London" });
  });
  assert.deepEqual(await loadTzMismatch(multiScope, range), { status: "unavailable" });
});

test("daily helpers list every day and widen only short ranges", async () => {
  const { metaDayKeys, widenMetaRange } = await import("../src/lib/meta-insights.ts");
  assert.deepEqual(metaDayKeys(range), ["2026-11-29", "2026-11-30", "2026-12-01"]);
  assert.deepEqual(widenMetaRange({ from: "2026-12-01", to: "2026-12-01" }), { from: "2026-11-25", to: "2026-12-01" });
  assert.deepEqual(widenMetaRange({ from: "2026-11-01", to: "2026-11-30" }), { from: "2026-11-01", to: "2026-11-30" });
});
