import { describe, expect, it } from 'vitest';
import { formatCardCode, isValidIsoDate, normalizeCardCode, parsePrice } from '../src/index.ts';

describe('isValidIsoDate', () => {
  it.each(['2025-01-31', '2024-02-29'])('accepts %s', (d) => expect(isValidIsoDate(d)).toBe(true));
  it.each(['2025-02-29', '2025-02-30', '2025-13-01', '2025-00-10', '2025-1-1', '31/01/2025', '2025-01-01T00:00', ''])(
    'rejects "%s"',
    (d) => expect(isValidIsoDate(d)).toBe(false),
  );
});

describe('parsePrice', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.05', 1205],
    ['0', 0],
    // 19.99 * 100 is not exact in floating point.
    ['19.99', 1999],
    [' 7.00 ', 700],
    ['10000000', 1_000_000_000],
  ])('parses "%s"', (text, cents) => expect(parsePrice(text)).toBe(cents));

  it.each(['', '-5', '$5', '1,200', '12,50', '1.234', '1e3', '.5', '5.', 'abc', '10000000.01'])(
    'rejects "%s"',
    (text) => expect(parsePrice(text)).toBeNull(),
  );
});

describe('card codes', () => {
  it('pads the number', () => {
    expect(formatCardCode('EMB', 7)).toBe('EMB-007');
    expect(formatCardCode('EMB', 120)).toBe('EMB-120');
  });
  it('normalizes case and spaces', () => expect(normalizeCardCode(' emb-007 ')).toBe('EMB-007'));
  it.each(['EMB-7', 'EMB007', 'EMBR-007', ''])('rejects "%s"', (c) => expect(normalizeCardCode(c)).toBeNull());
});
