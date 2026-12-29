import type { Copy, Subgrades } from '@card-grader/core';
import type { Db } from '../db.ts';

interface CopyRow {
  id: number;
  card_id: number;
  purchase_date: string;
  purchase_price_cents: number;
  notes: string;
  centering: number | null;
  corners: number | null;
  edges: number | null;
  surface: number | null;
}

function toCopy(row: CopyRow): Copy {
  const { centering, corners, edges, surface } = row;
  const graded = centering !== null && corners !== null && edges !== null && surface !== null;
  return {
    id: row.id,
    cardId: row.card_id,
    purchaseDate: row.purchase_date,
    purchasePriceCents: row.purchase_price_cents,
    notes: row.notes,
    subgrades: graded ? { centering, corners, edges, surface } : null,
  };
}

export type NewCopy = Omit<Copy, 'id' | 'subgrades'>;
export type PurchaseDetails = Pick<Copy, 'purchaseDate' | 'purchasePriceCents' | 'notes'>;

export function listCopies(db: Db): Copy[] {
  const rows = db.prepare('SELECT * FROM copies ORDER BY purchase_date DESC, id DESC').all();
  return (rows as unknown as CopyRow[]).map(toCopy);
}

export function getCopy(db: Db, id: number): Copy | null {
  const row = db.prepare('SELECT * FROM copies WHERE id = ?').get(id) as unknown as CopyRow | undefined;
  return row ? toCopy(row) : null;
}

export function insertCopy(db: Db, copy: NewCopy): number {
  const result = db
    .prepare('INSERT INTO copies (card_id, purchase_date, purchase_price_cents, notes) VALUES (?, ?, ?, ?)')
    .run(copy.cardId, copy.purchaseDate, copy.purchasePriceCents, copy.notes);
  return Number(result.lastInsertRowid);
}

export function updatePurchaseDetails(db: Db, id: number, details: PurchaseDetails): void {
  db.prepare('UPDATE copies SET purchase_date = ?, purchase_price_cents = ?, notes = ? WHERE id = ?').run(
    details.purchaseDate,
    details.purchasePriceCents,
    details.notes,
    id,
  );
}

export function setSubgrades(db: Db, id: number, subgrades: Subgrades): void {
  db.prepare('UPDATE copies SET centering = ?, corners = ?, edges = ?, surface = ? WHERE id = ?').run(
    subgrades.centering,
    subgrades.corners,
    subgrades.edges,
    subgrades.surface,
    id,
  );
}

/** Returns false when there was no such copy. */
export function deleteCopy(db: Db, id: number): boolean {
  return Number(db.prepare('DELETE FROM copies WHERE id = ?').run(id).changes) > 0;
}
