/** True for a real calendar date written as YYYY-MM-DD. */
export function isValidIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // Some engines roll 2025-02-30 over to March, so check it round-trips.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
