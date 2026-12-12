/**
 * Prices are stored as free-form display strings (e.g. "$85.00"), so discount
 * percentage is derived at render time rather than stored — it can't drift
 * out of sync with the price/sale price the way a manually-entered percent could.
 */
export function parsePriceNumber(value?: string): number | null {
  if (!value) return null;
  const num = parseFloat(value.replace(/[^0-9.]/g, ""));
  return isNaN(num) ? null : num;
}

/** Whole-number percent reduction from `price` to `salePrice`, or null if it can't be computed. */
export function getDiscountPercent(price?: string, salePrice?: string): number | null {
  const original = parsePriceNumber(price);
  const sale = parsePriceNumber(salePrice);
  if (original === null || sale === null || original <= 0 || sale >= original) return null;
  return Math.round(((original - sale) / original) * 100);
}

/** Whether a product's sale price is currently in effect, given its optional sale window. */
export function isSaleActive(product: { salePrice?: string; saleStart?: string; saleEnd?: string }): boolean {
  if (!product.salePrice) return false;
  const now = new Date();
  const start = product.saleStart ? new Date(product.saleStart) : null;
  const end = product.saleEnd ? new Date(product.saleEnd) : null;
  if (start && now < start) return false;
  if (end && now > end) return false;
  return true;
}

export const DEFAULT_CURRENCY = "USD";

/** Currencies selectable in the admin; `label` is the full name (used for titles/tooltips),
 *  `symbol` is the short glyph shown in the compact Symbol dropdown — matches what
 *  `formatPrice` actually renders for that currency (falls back to the ISO code when a
 *  currency has no widely-recognized symbol, e.g. PKR, AED, SAR). */
export const CURRENCIES: { code: string; label: string; symbol: string }[] = [
  { code: "USD", label: "USD — US Dollar ($)", symbol: "$" },
  { code: "PKR", label: "PKR — Pakistani Rupee", symbol: "PKR" },
  { code: "EUR", label: "EUR — Euro (€)", symbol: "€" },
  { code: "GBP", label: "GBP — British Pound (£)", symbol: "£" },
  { code: "AED", label: "AED — UAE Dirham", symbol: "AED" },
  { code: "SAR", label: "SAR — Saudi Riyal", symbol: "SAR" },
  { code: "INR", label: "INR — Indian Rupee (₹)", symbol: "₹" },
  { code: "CAD", label: "CAD — Canadian Dollar", symbol: "CA$" },
  { code: "AUD", label: "AUD — Australian Dollar", symbol: "A$" },
];

/**
 * Formats a stored price string/number as money in the given currency —
 * a recognizable symbol for international currencies (e.g. "$85.00",
 * "€85.00"), but the literal "PKR 85.00" for Pakistani Rupees, since PKR
 * has no widely-recognized symbol. `Intl.NumberFormat` already does exactly
 * this split (it falls back to printing the ISO code when a locale has no
 * narrow symbol for a currency), so no hand-rolled symbol map is needed.
 * Falls back to the raw stored string if the amount can't be parsed.
 */
export function formatPrice(amount?: string | number, currency?: string): string {
  const numeric = typeof amount === "number" ? amount : parsePriceNumber(amount);
  if (numeric === null) return typeof amount === "string" ? amount : "";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
    }).format(numeric);
  } catch {
    // Unknown/invalid currency code — fall back to a plain number.
    return numeric.toFixed(2);
  }
}
