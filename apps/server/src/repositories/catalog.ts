import { formatCardCode, type CardSet, type CardView, type Rarity } from '@card-grader/core';
import type { Db } from '../db.ts';

interface CardRow {
  id: number;
  set_id: number;
  number: number;
  name: string;
  rarity: Rarity;
  print_run: number | null;
  set_code: string;
  set_name: string;
}

const SELECT_CARDS = `
  SELECT cards.*, sets.code AS set_code, sets.name AS set_name
  FROM cards JOIN sets ON sets.id = cards.set_id`;

const toCard = (row: CardRow): CardView => ({
  id: row.id,
  setId: row.set_id,
  number: row.number,
  name: row.name,
  rarity: row.rarity,
  printRun: row.print_run,
  code: formatCardCode(row.set_code, row.number),
  setName: row.set_name,
});

export function listSets(db: Db): CardSet[] {
  return db
    .prepare('SELECT id, code, name, year, size FROM sets ORDER BY year, name')
    .all() as unknown as CardSet[];
}

export interface CardFilter {
  setId?: number | undefined;
  /** Text to find in the card name or code. */
  query?: string | undefined;
}

export function listCards(db: Db, filter: CardFilter = {}): CardView[] {
  const rows = db
    .prepare(`${SELECT_CARDS} WHERE ?1 IS NULL OR cards.set_id = ?1 ORDER BY sets.year, sets.name, cards.number`)
    .all(filter.setId ?? null) as unknown as CardRow[];
  const query = filter.query?.trim().toLowerCase() ?? '';
  return rows
    .map(toCard)
    .filter((card) => card.name.toLowerCase().includes(query) || card.code.toLowerCase().includes(query));
}

export function getCard(db: Db, id: number): CardView | null {
  const row = db.prepare(`${SELECT_CARDS} WHERE cards.id = ?`).get(id) as unknown as CardRow | undefined;
  return row ? toCard(row) : null;
}
