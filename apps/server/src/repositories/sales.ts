import type { Sale } from '@card-grader/core';
import { transaction, type Db } from '../db.ts';

const COLUMNS = 'id, card_id AS cardId, date, grade, price_cents AS priceCents';

export type NewSale = Omit<Sale, 'id'>;

/** Sales of one card, newest first. */
export function listSalesByCard(db: Db, cardId: number): Sale[] {
  return db
    .prepare(`SELECT ${COLUMNS} FROM sales WHERE card_id = ? ORDER BY date DESC, id DESC`)
    .all(cardId) as unknown as Sale[];
}

/** Sales of every card in the collection, grouped by card id. */
export function salesOfOwnedCards(db: Db): Map<number, Sale[]> {
  const sales = db
    .prepare(`SELECT ${COLUMNS} FROM sales WHERE card_id IN (SELECT card_id FROM copies)`)
    .all() as unknown as Sale[];
  return Map.groupBy(sales, (sale) => sale.cardId);
}

/** Adds all the sales, or none if one fails. */
export function insertSales(db: Db, sales: readonly NewSale[]): void {
  const insert = db.prepare('INSERT INTO sales (card_id, date, grade, price_cents) VALUES (?, ?, ?, ?)');
  transaction(db, () => {
    for (const sale of sales) insert.run(sale.cardId, sale.date, sale.grade, sale.priceCents);
  });
}
