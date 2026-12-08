import assert from "node:assert/strict";
import { test } from "node:test";
import { createMetaInsightsLoader, isMetaDateRangeValid, readMetaScopes } from "../src/lib/meta-insights.ts";

const range = { from: "2026-11-29", to: "2026-12-01" }; // Sunday through Tuesday
const account = { currency: "USD", timezone_name: "America/New_York" };
const websitePurchase = "offsite_conversion.fb_pixel_purchase";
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

const action = (value, type = websitePurchase) => ({ action_type: type, value: String(value) });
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
    status: "ready", token: "dummy-test-token", accountId: "123", campaignIds: ["1234", "789"],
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

test("requests scoped impression-day Insights, paginates safely, and sums before dividing", async () => {
  const { load, calls } = mockMeta(
    {
      data: [row("2026-11-29", 120, {
        actions: [action(3), action(99, "purchase")], action_values: [action(60), action(999, "purchase")],
      })],
      paging: { next: "https://untrusted.invalid/never-follow", cursors: { after: "fixture-cursor" } },
    },
    { data: [
      row("2026-11-30", 10, { actions: [action(1.5)], action_values: [action(15)] }),
      row("2026-12-01", 30),
    ] },
  );
  const report = await load(testScope, range);
  assert.equal(report.status, "ready");
  assert.equal(report.currency, "USD");
  assert.equal(report.timeZone, "America/New_York");
  assert.equal(report.hasActivity, true);
  assert.deepEqual(report.total, { spend: 160, purchases: 4.5, purchaseValue: 75, cpa: 160 / 4.5, roas: 75 / 160 });
  assert.deepEqual(report.weeks.map(({ from, to, partial, spend, roas }) => ({ from, to, partial, spend, roas })), [
    { from: "2026-11-30", to: "2026-12-01", partial: true, spend: 40, roas: 15 / 40 },
    { from: "2026-11-29", to: "2026-11-29", partial: true, spend: 120, roas: 60 / 120 },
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
  assert.equal(query.get("action_report_time"), "impression");
  assert.equal(query.get("use_unified_attribution_setting"), "true");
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
  assert.equal(report.hasActivity, false);
  assert.deepEqual(report.total, { spend: 0, purchases: 0, purchaseValue: 0, cpa: null, roas: null });
});

test("known zero purchases and missing attributed values are different", async () => {
  const empty = mockMeta({ data: [row("2026-11-29", 10)] });
  const noPurchases = await empty.load(testScope, range);
  assert.deepEqual(noPurchases.total, { spend: 10, purchases: 0, purchaseValue: 0, cpa: null, roas: 0 });
  const missing = mockMeta({ data: [row("2026-11-29", 10, { actions: [action(1)] })] });
  const withoutValue = await missing.load(testScope, range);
  assert.deepEqual(withoutValue.total, { spend: 10, purchases: 1, purchaseValue: null, cpa: 10, roas: null });
  const valueOnly = mockMeta({ data: [row("2026-11-29", 0, { action_values: [action(5)] })] });
  const withoutCount = await valueOnly.load(testScope, range);
  assert.deepEqual(withoutCount.total, { spend: 0, purchases: null, purchaseValue: 5, cpa: null, roas: null });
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
