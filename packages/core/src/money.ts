/** Highest amount accepted anywhere in the app: $10,000,000.00. */
export const MAX_PRICE_CENTS = 1_000_000_000;

/**
 * Parses a plain decimal amount such as "12", "12.5" or "12.50" into cents.
 * Returns null for anything else, including signs, symbols and separators.
 */
export function parsePrice(text: string): number | null {
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents <= MAX_PRICE_CENTS ? cents : null;
}
