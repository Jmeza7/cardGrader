import {
  computeGrade,
  MAX_GRADE,
  MIN_GRADE,
  type Card,
  type CardSet,
  type Copy,
  type Rarity,
  type Sale,
  type Subgrades,
} from '@card-grader/core';
import { SET_THEMES } from './names.ts';
import { Random } from './random.ts';

export const DEFAULT_SEED = 20260101;

const COPY_COUNT = 40;
const SALE_COUNT = 500;
/** Extra copies of cards that are already in the collection. */
const DUPLICATE_COPIES = 3;
const UNGRADED_COPIES = 4;
const NO_SALES_COPIES = 3;

// Fixed dates: the data must not change with the day it is generated.
const FIRST_PURCHASE = '2022-01-01';
const FIRST_SALE = '2024-01-01';
const LAST_DAY = '2026-11-30';

interface RarityProfile {
  /** Share of the set. Commons take whatever is left. */
  share: number;
  /** Typical price at grade 8. */
  baseCents: number;
  printRun: number | null;
  /** How likely a collector is to own it. */
  ownWeight: number;
}

const PROFILES: Record<Rarity, RarityProfile> = {
  legendary: { share: 0.04, baseCents: 24000, printRun: 250, ownWeight: 4 },
  epic: { share: 0.09, baseCents: 6500, printRun: 1000, ownWeight: 4 },
  rare: { share: 0.18, baseCents: 1800, printRun: 5000, ownWeight: 3 },
  uncommon: { share: 0.28, baseCents: 500, printRun: null, ownWeight: 1.5 },
  common: { share: 0, baseCents: 150, printRun: null, ownWeight: 1 },
};

/** Price relative to grade 8, for grades 1 to 10. */
const GRADE_FACTORS = [0.1, 0.13, 0.17, 0.23, 0.32, 0.48, 0.7, 1, 1.6, 3.2];

const NOTES = [
  '', '', '', 'Bought at a local fair', 'Traded with a friend', 'Pulled from a booster',
  'Stored in a hard case', 'Small print line on the back', 'Part of a bundle', 'Slight whitening on one corner',
];

export interface SeedData {
  sets: CardSet[];
  cards: Card[];
  copies: Copy[];
  sales: Sale[];
}

const pairKey = (cardId: number, grade: number): string => `${cardId}:${grade}`;

function randomDate(random: Random, from: string, to: string): string {
  const day = 24 * 60 * 60 * 1000;
  const start = Date.parse(from) / day;
  return new Date(random.int(start, Date.parse(to) / day) * day).toISOString().slice(0, 10);
}

function generateCatalog(random: Random): Pick<SeedData, 'sets' | 'cards'> {
  const sets: CardSet[] = [];
  const cards: Card[] = [];
  for (const { heads, tails, titles, ...set } of SET_THEMES) {
    const setId = sets.length + 1;
    sets.push({ id: setId, ...set });

    const names = random.shuffle(heads.flatMap((head) => tails.map((tail) => head + tail)));
    const special = (['legendary', 'epic', 'rare', 'uncommon'] as const).flatMap((rarity) =>
      Array<Rarity>(Math.round(PROFILES[rarity].share * set.size)).fill(rarity),
    );
    const commons = Array<Rarity>(set.size - special.length).fill('common');

    for (const [index, rarity] of random.shuffle([...special, ...commons]).entries()) {
      const name = names[index];
      if (name === undefined) throw new Error(`Set ${set.code} needs more names`);
      cards.push({
        id: cards.length + 1,
        setId,
        number: index + 1,
        name: `${name}, ${random.pick(titles)}`,
        rarity,
        printRun: PROFILES[rarity].printRun,
      });
    }
  }
  return { sets, cards };
}

function randomSubgrades(random: Random): Subgrades {
  const overall = random.int(6, 10);
  const score = () => Math.min(MAX_GRADE, Math.max(MIN_GRADE, overall + random.int(-1, 1)));
  return { centering: score(), corners: score(), edges: score(), surface: score() };
}

/** Generates the whole demo data set. The same seed always gives the same data. */
export function generateSeedData(seed: number = DEFAULT_SEED): SeedData {
  const random = new Random(seed);
  const { sets, cards } = generateCatalog(random);

  const typicalPrice = new Map(
    cards.map((card) => [card.id, PROFILES[card.rarity].baseCents * random.float(0.7, 1.6)]),
  );
  const price = (cardId: number, grade: number, noise: number): number => {
    const typical = (typicalPrice.get(cardId) ?? 0) * (GRADE_FACTORS[grade - 1] ?? 1);
    return Math.max(5, Math.round(typical * random.float(1 - noise, 1 + noise)));
  };

  // Pick the owned cards. The first ones are repeated as duplicates.
  const distinct = random
    .shuffle(cards, (card) => PROFILES[card.rarity].ownWeight)
    .slice(0, COPY_COUNT - DUPLICATE_COPIES);
  const owned = [...distinct.slice(0, DUPLICATE_COPIES), ...distinct];

  /** Card and grade pairs that must have sales, and pairs that must not. */
  const withSales = new Map<string, { cardId: number; grade: number }>();
  const withoutSales = new Set<string>();
  const copies = owned.map((card, index): Omit<Copy, 'id'> => {
    const fromEnd = owned.length - 1 - index;
    const subgrades = fromEnd < UNGRADED_COPIES ? null : randomSubgrades(random);
    const grade = subgrades && computeGrade(subgrades).finalGrade;
    if (grade !== null) {
      const key = pairKey(card.id, grade);
      if (fromEnd < UNGRADED_COPIES + NO_SALES_COPIES) withoutSales.add(key);
      else withSales.set(key, { cardId: card.id, grade });
    }
    const released = `${sets[card.setId - 1]?.year}-06-01`;
    return {
      cardId: card.id,
      purchaseDate: randomDate(random, released > FIRST_PURCHASE ? released : FIRST_PURCHASE, LAST_DAY),
      purchasePriceCents: Math.max(5, Math.round(price(card.id, grade ?? 8, 0.35) * 0.9)),
      notes: random.pick(NOTES),
      subgrades,
    };
  });

  const sales: Omit<Sale, 'id'>[] = [];
  const addSale = (cardId: number, grade: number) =>
    sales.push({
      cardId,
      date: randomDate(random, FIRST_SALE, LAST_DAY),
      grade,
      priceCents: price(cardId, grade, 0.18),
    });

  // Most sales go to what the collection needs; the rest spread over the catalog.
  for (const { cardId, grade } of withSales.values()) {
    for (let left = random.int(4, 10); left > 0; left -= 1) addSale(cardId, grade);
  }
  while (sales.length < SALE_COUNT) {
    const cardId = random.pick(cards).id;
    const grade = random.int(5, 10);
    if (!withoutSales.has(pairKey(cardId, grade))) addSale(cardId, grade);
  }

  // Number everything in date order, as if it had been added over time.
  copies.sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate));
  sales.sort((a, b) => a.date.localeCompare(b.date));
  return {
    sets,
    cards,
    copies: copies.map((copy, index) => ({ id: index + 1, ...copy })),
    sales: sales.map((sale, index) => ({ id: index + 1, ...sale })),
  };
}
