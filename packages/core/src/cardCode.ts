/** Builds the public card code, e.g. ("EMB", 12) -> "EMB-012". */
export function formatCardCode(setCode: string, number: number): string {
  return `${setCode}-${String(number).padStart(3, '0')}`;
}

/** Upper-cases a card code, or returns null when it is not shaped like "EMB-012". */
export function normalizeCardCode(text: string): string | null {
  const code = text.trim().toUpperCase();
  return /^[A-Z]{3}-\d{3}$/.test(code) ? code : null;
}
