const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const signedMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  signDisplay: 'exceptZero',
});
const signedPercent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const integer = new Intl.NumberFormat('en-US');

export const formatMoney = (cents: number): string => money.format(cents / 100);
export const formatGain = (cents: number): string => signedMoney.format(cents / 100);
export const formatPercent = (percent: number): string => signedPercent.format(percent / 100);
export const formatDate = (iso: string): string => date.format(new Date(`${iso}T00:00:00Z`));
export const formatInteger = (value: number): string => integer.format(value);

/** Today's date on this computer, as YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
