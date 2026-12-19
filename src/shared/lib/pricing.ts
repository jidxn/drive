export type PricingLine = { quantity: number; unitPriceMinor: number };

export type PricingInput = {
  lines: PricingLine[];
  discountAmountMinor?: number;
  deliveryFeeMinor?: number;
  /** Basis points: 1250 = 12.5% */
  taxRateBps?: number;
  /** true = listed prices already include tax (tax is informational). */
  taxInclusive?: boolean;
};

export type PricingTotals = {
  subtotalMinor: number;
  discountAmountMinor: number;
  deliveryFeeMinor: number;
  taxAmountMinor: number;
  totalAmountMinor: number;
};

/**
 * Single source of truth for order maths in integer MINOR units (pesewas, kobo, cents).
 * Used for both storefront previews and server-side checkout — client numbers are never trusted.
 */
export function computeTotals(input: PricingInput): PricingTotals {
  const subtotalMinor = input.lines.reduce(
    (sum, l) => sum + Math.max(0, l.quantity) * Math.max(0, l.unitPriceMinor),
    0,
  );
  const discountAmountMinor = Math.min(Math.max(0, input.discountAmountMinor ?? 0), subtotalMinor);
  const deliveryFeeMinor = Math.max(0, input.deliveryFeeMinor ?? 0);
  const taxableMinor = subtotalMinor - discountAmountMinor;
  const rate = Math.max(0, input.taxRateBps ?? 0) / 10_000;

  const taxAmountMinor = input.taxInclusive
    ? Math.round(taxableMinor - taxableMinor / (1 + rate))
    : Math.round(taxableMinor * rate);

  const totalAmountMinor = taxableMinor + deliveryFeeMinor + (input.taxInclusive ? 0 : taxAmountMinor);
  return { subtotalMinor, discountAmountMinor, deliveryFeeMinor, taxAmountMinor, totalAmountMinor };
}
