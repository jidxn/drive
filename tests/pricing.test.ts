import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeTotals } from "../src/shared/lib/pricing";

describe("computeTotals (checkout pricing)", () => {
  it("computes subtotal, delivery, and tax-inclusive totals in minor units", () => {
    const t = computeTotals({
      lines: [
        { quantity: 2, unitPriceMinor: 15_000 }, // 300.00
        { quantity: 1, unitPriceMinor: 5_000 }, // 50.00
      ],
      discountAmountMinor: 5_000, // 50.00 off -> 300.00 taxable
      deliveryFeeMinor: 2_500, // 25.00
      taxRateBps: 1500, // 15%
      taxInclusive: true,
    });

    assert.equal(t.subtotalMinor, 35_000);
    assert.equal(t.discountAmountMinor, 5_000);
    assert.equal(t.deliveryFeeMinor, 2_500);
    assert.equal(t.taxAmountMinor, Math.round(30_000 - 30_000 / 1.15));
    // Inclusive tax does not add on top of taxable subtotal
    assert.equal(t.totalAmountMinor, 32_500);
  });

  it("adds tax on top when taxInclusive is false", () => {
    const t = computeTotals({
      lines: [{ quantity: 1, unitPriceMinor: 10_000 }],
      taxRateBps: 1250, // 12.5%
      taxInclusive: false,
      deliveryFeeMinor: 1_000,
    });

    assert.equal(t.taxAmountMinor, 1_250);
    assert.equal(t.totalAmountMinor, 12_250);
  });

  it("clamps discount to subtotal and ignores negative quantities or prices", () => {
    const t = computeTotals({
      lines: [
        { quantity: -3, unitPriceMinor: 5_000 },
        { quantity: 1, unitPriceMinor: 4_000 },
      ],
      discountAmountMinor: 99_999,
      deliveryFeeMinor: -500,
    });

    assert.equal(t.subtotalMinor, 4_000);
    assert.equal(t.discountAmountMinor, 4_000);
    assert.equal(t.deliveryFeeMinor, 0);
    assert.equal(t.totalAmountMinor, 0);
  });
});
