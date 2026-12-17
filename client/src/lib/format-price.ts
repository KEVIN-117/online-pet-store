/**
 * Formats an integer amount in cents into a display price string (e.g. 5490 -> "$ 54.90").
 * Uses integer arithmetic only to avoid floating-point precision issues.
 */
export function formatPriceFromCents(
  cents: number,
  currencySymbol = "$",
): string {
  const safeCents = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  const isNegative = safeCents < 0;
  const absCents = Math.abs(safeCents);
  const whole = Math.floor(absCents / 100);
  const fraction = String(absCents % 100).padStart(2, "0");
  const sign = isNegative ? "-" : "";

  return `${sign}${currencySymbol} ${whole}.${fraction}`;
}
