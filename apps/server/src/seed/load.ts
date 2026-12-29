import { transaction, type Db } from '../db.ts';
import type { SeedData } from './generate.ts';

export function isEmpty(db: Db): boolean {
  return db.prepare('SELECT 1 FROM sets LIMIT 1').get() === undefined;
}

/** Replaces everything in the database with the given data. */
export function loadSeedData(db: Db, data: SeedData): void {
  transaction(db, () => {
    db.exec('DELETE FROM sales; DELETE FROM copies; DELETE FROM cards; DELETE FROM sets;');

    const addSet = db.prepare('INSERT INTO sets (id, code, name, year, size) VALUES (?, ?, ?, ?, ?)');
    for (const s of data.sets) addSet.run(s.id, s.code, s.name, s.year, s.size);

    const addCard = db.prepare(
      'INSERT INTO cards (id, set_id, number, name, rarity, print_run) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const c of data.cards) addCard.run(c.id, c.setId, c.number, c.name, c.rarity, c.printRun);

    const addCopy = db.prepare(
      `INSERT INTO copies
         (id, card_id, purchase_date, purchase_price_cents, notes, centering, corners, edges, surface)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const c of data.copies) {
      const g = c.subgrades;
      addCopy.run(
        c.id, c.cardId, c.purchaseDate, c.purchasePriceCents, c.notes,
        g?.centering ?? null, g?.corners ?? null, g?.edges ?? null, g?.surface ?? null,
      );
    }

    const addSale = db.prepare('INSERT INTO sales (id, card_id, date, grade, price_cents) VALUES (?, ?, ?, ?, ?)');
    for (const s of data.sales) addSale.run(s.id, s.cardId, s.date, s.grade, s.priceCents);
  });
}
