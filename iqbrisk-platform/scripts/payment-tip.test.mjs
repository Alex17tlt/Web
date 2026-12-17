import assert from "node:assert/strict";
import test from "node:test";
import { placePaymentTip } from "../src/app/funnel/PaymentIssuesTip.tsx";

test("keeps a wide tip inside a narrow viewport when the button sits mid-screen", () => {
  const box = placePaymentTip({ top: 80, right: 190, bottom: 100 }, { width: 390, height: 700 }, 240);
  assert.ok(box.left >= 12);
  assert.ok(box.left + box.width <= 390 - 12);
  assert.ok(box.top >= 12);
  assert.ok(box.top + Math.min(240, box.maxHeight) <= 700 - 12);
});

test("opens above the button when the card would run off the bottom", () => {
  const box = placePaymentTip({ top: 640, right: 280, bottom: 660 }, { width: 800, height: 700 }, 220);
  assert.ok(box.top < 640);
  assert.ok(box.top >= 12);
  assert.ok(box.left + box.width <= 800 - 12);
});
