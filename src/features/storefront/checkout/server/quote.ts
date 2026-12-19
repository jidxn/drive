import "server-only";

import { evaluateCoupon } from "@/features/admin/coupons/server/core";
import type { CartView } from "@/features/storefront/cart/server/queries";
import { computeTotals, type PricingTotals } from "@/shared/lib/pricing";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export type CheckoutQuote = PricingTotals & {
  currency: string;
  couponId: string | null;
  couponCode: string | null;
  couponError: string | null;
  freeDeliveryThresholdMinor: number | null;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
};

/**
 * Prices a cart for checkout using LIVE product prices and uncached store settings.
 * The only numbers that ever reach Paystack come from here.
 */
export async function quoteCart(
  cart: CartView,
  opts: { fulfilment: "delivery" | "pickup"; couponCode?: string | null },
): Promise<CheckoutQuote> {
  const settings = await getStoreSettingsUncached();
  const lines = cart.lines.filter((l) => !l.issue);
  const subtotalMinor = lines.reduce((s, l) => s + l.unitPriceMinor * l.quantity, 0);

  let couponId: string | null = null;
  let couponCode: string | null = null;
  let couponError: string | null = null;
  let discountAmountMinor = 0;
  if (opts.couponCode) {
    const result = await evaluateCoupon(opts.couponCode, subtotalMinor);
    if (result.valid) {
      couponId = result.couponId;
      couponCode = result.code;
      discountAmountMinor = result.discountAmountMinor;
    } else {
      couponError = result.error;
    }
  }

  const qualifiesForFree =
    settings.freeDeliveryThresholdMinor !== null &&
    subtotalMinor - discountAmountMinor >= settings.freeDeliveryThresholdMinor;
  const deliveryFeeMinor = opts.fulfilment === "delivery" && !qualifiesForFree ? settings.deliveryFeeMinor : 0;

  const totals = computeTotals({
    lines,
    discountAmountMinor,
    deliveryFeeMinor,
    taxRateBps: settings.taxRateBps,
    taxInclusive: settings.taxInclusive,
  });

  return {
    ...totals,
    currency: settings.currency,
    couponId,
    couponCode,
    couponError,
    freeDeliveryThresholdMinor: settings.freeDeliveryThresholdMinor,
    deliveryEnabled: settings.deliveryEnabled,
    pickupEnabled: settings.pickupEnabled,
  };
}
