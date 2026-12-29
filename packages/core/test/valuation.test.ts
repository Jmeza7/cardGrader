import { describe, expect, it } from 'vitest';
import {
  referencePrice,
  summarizeCollection,
  valueCopy,
  type CopyValuation,
  type Sale,
} from '../src/index.ts';

let nextId = 1;
const sale = (date: string, priceCents: number, grade = 8): Sale => ({
  id: nextId++,
  cardId: 1,
  date,
  grade,
  priceCents,
});
const all = (n: number) => ({ centering: n, corners: n, edges: n, surface: n });

describe('referencePrice', () => {
  it('returns null without sales at that grade', () => {
    expect(referencePrice([], 8)).toBeNull();
    expect(referencePrice([sale('2025-01-01', 100, 7), sale('2025-01-01', 100, 9)], 8)).toBeNull();
  });

  it('ignores sales at other grades', () => {
    const sales = [sale('2025-01-01', 100), sale('2025-02-01', 9000, 10)];
    expect(referencePrice(sales, 8)?.priceCents).toBe(100);
  });

  it('uses only the five latest sales, whatever the input order', () => {
    const sales = [
      sale('2025-03-01', 300),
      sale('2020-01-01', 99999),
      sale('2025-05-01', 500),
      sale('2025-01-01', 100),
      sale('2025-04-01', 400),
      sale('2025-02-01', 200),
    ];
    const reference = referencePrice(sales, 8);
    expect(reference?.priceCents).toBe(300);
    expect(reference?.sales.map((s) => s.priceCents)).toEqual([500, 400, 300, 200, 100]);
  });

  it('breaks date ties by the most recently added sale', () => {
    const sales = [1, 2, 3, 4, 5, 6].map((n) => sale('2025-01-01', n * 100));
    expect(referencePrice(sales, 8)?.sales.map((s) => s.priceCents)).toEqual([600, 500, 400, 300, 200]);
  });

  it('rounds half cents', () => {
    expect(referencePrice([sale('2025-01-01', 100), sale('2025-01-02', 101)], 8)?.priceCents).toBe(101);
  });
});

describe('valueCopy', () => {
  it('gives no value to an ungraded copy', () => {
    const copy = { subgrades: null, purchasePriceCents: 100 };
    expect(valueCopy(copy, [sale('2025-01-01', 100)])).toEqual({ status: 'ungraded' });
  });

  it('gives no value when its grade has no sales', () => {
    const copy = { subgrades: all(9), purchasePriceCents: 100 };
    expect(valueCopy(copy, [sale('2025-01-01', 100, 8)])).toEqual({ status: 'no-sales', grade: 9 });
  });

  it('looks up the final grade, after the cap', () => {
    const copy = { subgrades: { ...all(10), surface: 6 }, purchasePriceCents: 1000 };
    const sales = [sale('2025-01-01', 700, 7), sale('2025-01-01', 9000, 9)];
    expect(valueCopy(copy, sales)).toMatchObject({
      status: 'valued',
      grade: 7,
      valueCents: 700,
      gainCents: -300,
    });
  });
});

describe('summarizeCollection', () => {
  const valued = (valueCents: number, cost: number) => ({
    purchasePriceCents: cost,
    valuation: {
      status: 'valued',
      grade: 8,
      valueCents,
      gainCents: valueCents - cost,
      referenceSales: [],
    } satisfies CopyValuation,
  });

  it('handles an empty collection', () => {
    expect(summarizeCollection([])).toMatchObject({
      totalCopies: 0,
      totalValueCents: 0,
      gainCents: 0,
      gainPercent: null,
    });
  });

  it('leaves copies without a value out of the gain', () => {
    const summary = summarizeCollection([
      valued(1500, 1000),
      valued(700, 1000),
      { purchasePriceCents: 5000, valuation: { status: 'ungraded' } },
      { purchasePriceCents: 3000, valuation: { status: 'no-sales', grade: 9 } },
    ]);
    expect(summary).toEqual({
      totalCopies: 4,
      valuedCopies: 2,
      ungradedCopies: 1,
      noSalesCopies: 1,
      totalCostCents: 10000,
      valuedCostCents: 2000,
      totalValueCents: 2200,
      gainCents: 200,
      gainPercent: 10,
    });
  });

  it('has no percentage when the valued copies were free', () => {
    expect(summarizeCollection([valued(500, 0)])).toMatchObject({ gainCents: 500, gainPercent: null });
  });
});
