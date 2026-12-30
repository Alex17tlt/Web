import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ACTIVE_TEST_EXPERIMENT,
  experimentTableConfig,
  isHistoricalTestFlow,
  isTestStoredFlow,
  normalizeExperimentTraffic,
  resolveExperimentFlow,
  TEST_SPLIT_FLOWS,
} from "../src/lib/test-flows.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testHtml = fs.readFileSync(path.join(__dirname, "../public/test/index.html"), "utf8");

test("ACTIVE_TEST_EXPERIMENT config is complete and wired into TEST_SPLIT_FLOWS", () => {
  assert.ok(TEST_SPLIT_FLOWS.includes(ACTIVE_TEST_EXPERIMENT.variantA));
  assert.ok(TEST_SPLIT_FLOWS.includes(ACTIVE_TEST_EXPERIMENT.variantB));
  assert.notEqual(ACTIVE_TEST_EXPERIMENT.variantA, ACTIVE_TEST_EXPERIMENT.variantB);
  assert.ok(["half", "post_quiz"].includes(ACTIVE_TEST_EXPERIMENT.placement));
  assert.ok(ACTIVE_TEST_EXPERIMENT.fromStep && ACTIVE_TEST_EXPERIMENT.toStep);
  assert.ok(ACTIVE_TEST_EXPERIMENT.title && ACTIVE_TEST_EXPERIMENT.titleShort && ACTIVE_TEST_EXPERIMENT.metricLabel);
  assert.ok(ACTIVE_TEST_EXPERIMENT.summary && ACTIVE_TEST_EXPERIMENT.descA && ACTIVE_TEST_EXPERIMENT.descB);
  assert.ok(ACTIVE_TEST_EXPERIMENT.minSample > 0);
});

test("isTestStoredFlow and isHistoricalTestFlow cover all /test variants", () => {
  assert.equal(isTestStoredFlow("default"), true);
  assert.equal(isTestStoredFlow("offer_b"), true);
  assert.equal(isTestStoredFlow("horizon"), true);
  assert.equal(isTestStoredFlow("circles"), true);
  assert.equal(isTestStoredFlow("triangles"), true);
  assert.equal(isTestStoredFlow("quiz"), false);
  assert.equal(isTestStoredFlow(null), false);
  assert.equal(isTestStoredFlow(undefined), false);

  assert.equal(isHistoricalTestFlow("circles"), true);
  assert.equal(isHistoricalTestFlow("triangles"), true);
  assert.equal(isHistoricalTestFlow("horizon"), true);
  assert.equal(isHistoricalTestFlow("default"), false);
  assert.equal(isHistoricalTestFlow("offer_b"), false);
});

test("normalizeExperimentTraffic forces 0 for winner_a and 100 for winner_b", () => {
  assert.equal(normalizeExperimentTraffic("winner_a", 50), 0);
  assert.equal(normalizeExperimentTraffic("winner_b", 50), 100);
  assert.equal(normalizeExperimentTraffic("running", 50), 50);
  assert.equal(normalizeExperimentTraffic("running", 140), 100);
  assert.equal(normalizeExperimentTraffic("running", -10), 0);
  assert.equal(normalizeExperimentTraffic("running", 33.6), 34);
  assert.equal(normalizeExperimentTraffic("running", Number.NaN), ACTIVE_TEST_EXPERIMENT.defaultTrafficB);
});

test("resolveExperimentFlow overrides stale savedFlow once a winner is picked", () => {
  assert.equal(
    resolveExperimentFlow(
      { variantA: "default", variantB: "offer_b", trafficB: 0, status: "winner_a" },
      { savedFlow: "offer_b", random: 0.99 },
    ),
    "default",
  );
  assert.equal(
    resolveExperimentFlow(
      { variantA: "default", variantB: "offer_b", trafficB: 100, status: "winner_b" },
      { savedFlow: "default", random: 0.01 },
    ),
    "offer_b",
  );
});

test("resolveExperimentFlow keeps savedFlow sticky while running with split traffic", () => {
  const running = { variantA: "default", variantB: "offer_b", trafficB: 50, status: "running" };
  assert.equal(resolveExperimentFlow(running, { savedFlow: "default", random: 0.99 }), "default");
  assert.equal(resolveExperimentFlow(running, { savedFlow: "offer_b", random: 0.01 }), "offer_b");
  assert.equal(resolveExperimentFlow(running, { savedFlow: "horizon", random: 0.1 }), "offer_b");
  assert.equal(resolveExperimentFlow(running, { savedFlow: null, random: 0.49 }), "offer_b");
  assert.equal(resolveExperimentFlow(running, { savedFlow: null, random: 0.5 }), "default");
});

test("resolveExperimentFlow honors 0% and 100% trafficB even when status is running", () => {
  assert.equal(
    resolveExperimentFlow(
      { variantA: "default", variantB: "offer_b", trafficB: 0, status: "running" },
      { savedFlow: "offer_b", random: 0.0 },
    ),
    "default",
  );
  assert.equal(
    resolveExperimentFlow(
      { variantA: "default", variantB: "offer_b", trafficB: 100, status: "running" },
      { savedFlow: "default", random: 0.99 },
    ),
    "offer_b",
  );
});

test("/test always renders the winning horizon #half screen regardless of st.flow", () => {
  assert.match(testHtml, /info\(\)\{return horizonHalf\(\);?\}/);
  assert.doesNotMatch(testHtml, /PACK\.half\b/);
  assert.doesNotMatch(testHtml, /st\.flow\s*===\s*'horizon'/);
  assert.match(testHtml, /classList\.toggle\('halffit',s\.id==='half'\)/);
  assert.match(testHtml, /const compactHalf=s\.id==='half'&&\(window\.innerHeight\|\|0\)<700;/);
  assert.match(testHtml, /if\(s\.id==='half'\)startHorizonArc\(\);/);
});

test("historical /test variants are not left as live st.flow gates in public/test/index.html", () => {
  const activeVariants = new Set([ACTIVE_TEST_EXPERIMENT.variantA, ACTIVE_TEST_EXPERIMENT.variantB]);
  const gatedFlows = new Set(
    [...testHtml.matchAll(/st\.flow\s*===\s*'([^']+)'/g)].map((m) => m[1]),
  );
  for (const flow of gatedFlows) {
    assert.ok(
      activeVariants.has(flow) || flow === "triangles",
      `public/test/index.html still gates UI on non-active flow "${flow}". Promote the winner or remove the dead branch.`,
    );
  }
});

test("ensureSession auto-mounting pre-opened card fields does not fire pay_click", () => {
  assert.match(testHtml, /if\(app\.querySelector\('#cocard'\)\?\.classList\.contains\('open'\)\)showCardFields\(false\);/);
  assert.match(testHtml, /function showCardFields\(track=true\)/);
  assert.match(testHtml, /el\.on\('focus',\(\)=>\{trackCardClick\(\);/);
});

test("experimentTableConfig uses fromStep denominator for post_quiz offer tests and visitors for question tests", () => {
  const offerCfg = experimentTableConfig({ placement: "post_quiz", fromStep: "offer" });
  assert.equal(offerCfg.isOfferTest, true);
  assert.equal(offerCfg.denominatorStep, "offer");
  assert.equal(offerCfg.showOfferColumn, true);
  assert.equal(offerCfg.conversionLabel, "Конверсия (оффер → триал)");
  assert.equal(offerCfg.clickRateLabel, "Оффер → клик");
  assert.equal(offerCfg.revenuePerLabel, "Выручка / оффер");

  const questionCfg = experimentTableConfig({ placement: "half", fromStep: "half" });
  assert.equal(questionCfg.isOfferTest, false);
  assert.equal(questionCfg.denominatorStep, null);
  assert.equal(questionCfg.showOfferColumn, false);
  assert.equal(questionCfg.conversionLabel, "Конверсия");
  assert.equal(questionCfg.clickRateLabel, null);
  assert.equal(questionCfg.revenuePerLabel, "Выручка / визит");
});
