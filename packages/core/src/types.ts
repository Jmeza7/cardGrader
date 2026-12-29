export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];

export interface CardSet {
  id: number;
  /** Three-letter code used in card codes, e.g. "EMB". */
  code: string;
  name: string;
  year: number;
  /** Number of cards in the complete set. */
  size: number;
}

export interface Card {
  id: number;
  setId: number;
  number: number;
  name: string;
  rarity: Rarity;
  /** Copies printed, or null for an unlimited run. */
  printRun: number | null;
}

export const SUBGRADE_KEYS = ['centering', 'corners', 'edges', 'surface'] as const;
export type SubgradeKey = (typeof SUBGRADE_KEYS)[number];
/** Integer scores from 1 (worst) to 10 (best). */
export type Subgrades = Record<SubgradeKey, number>;

/** One physical card owned by the collector. */
export interface Copy {
  id: number;
  cardId: number;
  /** ISO date, YYYY-MM-DD. */
  purchaseDate: string;
  purchasePriceCents: number;
  notes: string;
  /** Null until the collector grades the copy. */
  subgrades: Subgrades | null;
}

/** A reference sale of a card at a given final grade. */
export interface Sale {
  id: number;
  cardId: number;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  grade: number;
  priceCents: number;
}
