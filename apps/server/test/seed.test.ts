import { describe, expect, it } from 'vitest';
import { summarizeCollection } from '@card-grader/core';
import { listCopyViews } from '../src/copyViews.ts';
import { openDb } from '../src/db.ts';
import { generateSeedData } from '../src/seed/generate.ts';
import { isEmpty, loadSeedData } from '../src/seed/load.ts';

describe('seed data', () => {
  const data = generateSeedData();

  it('is the same for the same seed and different for another', () => {
    expect(generateSeedData()).toEqual(data);
    expect(generateSeedData(1)).not.toEqual(data);
  });

  it('has the expected amounts', () => {
    expect([data.sets, data.cards, data.copies, data.sales].map((list) => list.length)).toEqual([3, 120, 40, 500]);
  });

  it('fills every set with unique card names', () => {
    for (const set of data.sets) {
      expect(data.cards.filter((card) => card.setId === set.id).map((card) => card.number)).toEqual(
        Array.from({ length: set.size }, (_, index) => index + 1),
      );
    }
    expect(new Set(data.cards.map((card) => card.name)).size).toBe(120);
  });

  it('has no copy bought before its set came out', () => {
    const years = new Map(data.cards.map((c) => [c.id, data.sets.find((s) => s.id === c.setId)?.year ?? 0]));
    for (const copy of data.copies) {
      expect(Number(copy.purchaseDate.slice(0, 4))).toBeGreaterThanOrEqual(years.get(copy.cardId) ?? 0);
    }
  });

  it('shows every valuation state, and loading it again replaces the data', () => {
    const db = openDb(':memory:');
    expect(isEmpty(db)).toBe(true);
    loadSeedData(db, data);
    loadSeedData(db, data);
    expect(isEmpty(db)).toBe(false);
    expect(summarizeCollection(listCopyViews(db))).toMatchObject({
      totalCopies: 40,
      valuedCopies: 33,
      ungradedCopies: 4,
      noSalesCopies: 3,
    });
  });
});
