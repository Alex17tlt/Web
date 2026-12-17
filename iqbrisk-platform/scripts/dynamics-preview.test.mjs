import assert from "node:assert/strict";
import { test } from "node:test";
import { sliceView, spanDelta } from "../src/app/funnel/dynamics/metrics.ts";

const view = {
  days: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"],
  series: { visitors: [1, 2, 3, 10, 10, 10, 10, 10, 10, 20] },
  note: "range",
  timeZone: "UTC+3",
};

test("sliceView keeps only the last 7 calendar days", () => {
  const sliced = sliceView(view, "2026-12-04", "2026-12-10");
  assert.ok(sliced);
  assert.deepEqual(sliced.days, view.days.slice(3));
  assert.deepEqual(sliced.series.visitors, [10, 10, 10, 10, 10, 10, 20]);
  assert.equal(sliced.note, null);
  assert.equal(sliceView(view, "2026-12-08", "2026-12-10"), null);
  assert.equal(sliceView(view, "2026-11-01", "2026-12-10"), null);
});

test("spanDelta compares the first reported day in that window with the last", () => {
  const sliced = sliceView(view, "2026-12-04", "2026-12-10");
  assert.deepEqual(spanDelta("count", sliced.series.visitors), { label: "+100.0%", dir: 1 });
  assert.deepEqual(spanDelta("percent", [1, null, 3]), { label: "+2.00 п.п.", dir: 1 });
  assert.equal(spanDelta("count", [4]), null);
});
