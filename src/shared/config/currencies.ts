/**
 * Currencies the store can sell in: what Paystack settles in. Every one has
 * 2 decimal places, so money is stored everywhere as integer MINOR units
 * (pesewas, kobo, cents): 12.50 GHS is stored as 1250. Never store floats.
 */
export const CURRENCIES = [
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵" },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "ZAR", name: "South African Rand", symbol: "R" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh" },
  { code: "USD", name: "US Dollar", symbol: "$" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];
export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

const MINOR_PER_MAJOR = 100;

/** 1250 → 12.5 (for form inputs). */
export function minorToMajor(minor: number) {
  return minor / MINOR_PER_MAJOR;
}

/** "12.50" or 12.5 → 1250. Rounds to the nearest minor unit. Returns NaN for non-numbers. */
export function majorToMinor(major: number | string) {
  const n = typeof major === "string" ? Number(major.trim()) : major;
  return Math.round(n * MINOR_PER_MAJOR);
}

/** 1250, "GHS" → "GH₵12.50" (locale formatting, symbol from Intl). */
export function formatMoney(minor: number, currency: string, locale = "en-GH") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2 }).format(
    minorToMajor(minor),
  );
}
