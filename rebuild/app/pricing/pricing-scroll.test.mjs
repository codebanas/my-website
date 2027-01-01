import assert from "node:assert/strict";
import { test } from "node:test";
import { pricingPosition } from "./pricing-scroll.mjs";

test("a single stable destination centers cards and tax below the back button", () => {
  const geometry = { top: 344, height: 588, viewport: 900, back: 52 };
  for (const y of [25, 40, 68, 95, 30]) {
    const { lift, compensation, centered } = pricingPosition(geometry, y);
    assert.equal(lift, 162);
    assert.equal(344 - y + compensation - lift + 588 / 2, (900 + 52) / 2);
    assert.equal(centered, true);
  }
  assert.deepEqual(pricingPosition(geometry, 0), { lift: 0, compensation: 0, centered: false });
});

test("short screens keep the bottom note reachable and release the group to native scroll", () => {
  const geometry = { top: 258, height: 811, viewport: 640, back: 52 };
  const end = 258 + 811 + 48 - 640;
  const { lift, compensation, centered } = pricingPosition(geometry, end);
  assert.equal(centered, false);
  assert.equal(258 - end + compensation - lift + 811, 640 - 48);
  assert.equal(pricingPosition(geometry, 48).lift, lift);
});

test("resizing or changing the height of the cards recomputes the target", () => {
  const metrics = { top: 320, height: 550, viewport: 820, back: 48 };
  assert.equal(pricingPosition(metrics, 50).lift, 161);
  assert.equal(pricingPosition({ ...metrics, height: 600 }, 50).lift, 186);
  assert.equal(pricingPosition({ ...metrics, viewport: 920 }, 50).lift, 111);
});

test("a full scroll keeps the cards centered even beyond the initial travel distance", () => {
  for (const y of [26, 80, 144, 190, 144, 32]) {
    const { lift, compensation } = pricingPosition({top: 340, height: 660, viewport: 900, back: 52}, y);
    assert.equal(340 - y + compensation - lift, 146);
  }
});
