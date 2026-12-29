import { computeGrade, valueCopy, type CardView, type Copy, type CopyView, type Sale } from '@card-grader/core';
import type { Db } from './db.ts';
import { getCard, listCards } from './repositories/catalog.ts';
import { getCopy, listCopies } from './repositories/copies.ts';
import { listSalesByCard, salesOfOwnedCards } from './repositories/sales.ts';

function toView(copy: Copy, card: CardView | null | undefined, sales: readonly Sale[]): CopyView {
  // The foreign key guarantees the card exists.
  if (!card) throw new Error(`Copy ${copy.id} points to missing card ${copy.cardId}`);
  return {
    ...copy,
    card,
    grade: copy.subgrades && computeGrade(copy.subgrades),
    valuation: valueCopy(copy, sales),
  };
}

export function getCopyView(db: Db, id: number): CopyView | null {
  const copy = getCopy(db, id);
  return copy && toView(copy, getCard(db, copy.cardId), listSalesByCard(db, copy.cardId));
}

export function listCopyViews(db: Db): CopyView[] {
  const cards = new Map(listCards(db).map((card) => [card.id, card]));
  const sales = salesOfOwnedCards(db);
  return listCopies(db).map((copy) => toView(copy, cards.get(copy.cardId), sales.get(copy.cardId) ?? []));
}
