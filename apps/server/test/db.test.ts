import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDb } from '../src/db.ts';
import { getCopy, insertCopy } from '../src/repositories/copies.ts';
import { insertSales, listSalesByCard } from '../src/repositories/sales.ts';
import { testDb } from './fixture.ts';

const COPY = { cardId: 1, purchaseDate: '2025-01-01', purchasePriceCents: 100, notes: '' };

describe('database', () => {
  it('rejects a partly graded copy', () => {
    const db = testDb();
    const id = insertCopy(db, COPY);
    expect(() => db.prepare('UPDATE copies SET edges = 8 WHERE id = ?').run(id)).toThrow(/CHECK/);
  });

  it('rejects a copy of a card that does not exist', () => {
    expect(() => insertCopy(testDb(), { ...COPY, cardId: 99 })).toThrow(/FOREIGN KEY/);
  });

  it('adds no sales when one of them fails', () => {
    const db = testDb();
    const good = { cardId: 1, date: '2025-01-01', grade: 8, priceCents: 100 };
    expect(() => insertSales(db, [good, { ...good, grade: 11 }])).toThrow(/CHECK/);
    expect(listSalesByCard(db, 1)).toEqual([]);
  });

  it('keeps data in the file after reopening', () => {
    const folder = mkdtempSync(join(tmpdir(), 'card-grader-'));
    const path = join(folder, 'nested', 'test.db');
    try {
      const first = openDb(path);
      first.exec(`INSERT INTO sets VALUES (1, 'AAA', 'Set', 2020, 1);
                  INSERT INTO cards VALUES (1, 1, 1, 'Card', 'common', NULL);`);
      const id = insertCopy(first, COPY);
      first.close();
      const second = openDb(path);
      expect(getCopy(second, id)).toEqual({ id, ...COPY, subgrades: null });
      second.close();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
