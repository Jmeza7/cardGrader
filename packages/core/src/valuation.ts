import { computeGrade } from './grading.ts';
import { median } from './stats.ts';
import type { Copy, Sale } from './types.ts';

/** How many of the latest sales the reference price looks at. */
export const REFERENCE_SALES_COUNT = 5;

export interface ReferencePrice {
  priceCents: number;
  /** The sales behind the price, newest first. */
  sales: Sale[];
}

/**
 * Median of the latest sales at exactly this grade, or null when there are
 * none. `sales` must all belong to the same card.
 */
export function referencePrice(sales: readonly Sale[], grade: number): ReferencePrice | null {
  const latest = sales
    .filter((sale) => sale.grade === grade)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, REFERENCE_SALES_COUNT);
  const price = median(latest.map((sale) => sale.priceCents));
  // An even number of sales can produce half a cent.
  return price === null ? null : { priceCents: Math.round(price), sales: latest };
}

export type CopyValuation =
  | { status: 'ungraded' }
  | { status: 'no-sales'; grade: number }
  | {
      status: 'valued';
      grade: number;
      valueCents: number;
      /** Value minus purchase price. */
      gainCents: number;
      referenceSales: Sale[];
    };

/** Values one copy. `cardSales` are the sales of its card, at any grade. */
export function valueCopy(
  copy: Pick<Copy, 'subgrades' | 'purchasePriceCents'>,
  cardSales: readonly Sale[],
): CopyValuation {
  if (copy.subgrades === null) return { status: 'ungraded' };
  const grade = computeGrade(copy.subgrades).finalGrade;
  const reference = referencePrice(cardSales, grade);
  if (reference === null) return { status: 'no-sales', grade };
  return {
    status: 'valued',
    grade,
    valueCents: reference.priceCents,
    gainCents: reference.priceCents - copy.purchasePriceCents,
    referenceSales: reference.sales,
  };
}

export interface CollectionSummary {
  totalCopies: number;
  valuedCopies: number;
  ungradedCopies: number;
  noSalesCopies: number;
  /** Purchase price of every copy. */
  totalCostCents: number;
  /** Purchase price of the valued copies only: the basis for the gain. */
  valuedCostCents: number;
  totalValueCents: number;
  gainCents: number;
  /** Gain relative to valuedCostCents, or null when that cost is zero. */
  gainPercent: number | null;
}

/** Totals for a collection. Copies without a value never count as zero. */
export function summarizeCollection(
  items: readonly { purchasePriceCents: number; valuation: CopyValuation }[],
): CollectionSummary {
  const summary: CollectionSummary = {
    totalCopies: items.length,
    valuedCopies: 0,
    ungradedCopies: 0,
    noSalesCopies: 0,
    totalCostCents: 0,
    valuedCostCents: 0,
    totalValueCents: 0,
    gainCents: 0,
    gainPercent: null,
  };
  for (const { purchasePriceCents, valuation } of items) {
    summary.totalCostCents += purchasePriceCents;
    if (valuation.status === 'ungraded') summary.ungradedCopies += 1;
    else if (valuation.status === 'no-sales') summary.noSalesCopies += 1;
    else {
      summary.valuedCopies += 1;
      summary.valuedCostCents += purchasePriceCents;
      summary.totalValueCents += valuation.valueCents;
    }
  }
  summary.gainCents = summary.totalValueCents - summary.valuedCostCents;
  if (summary.valuedCostCents > 0) {
    summary.gainPercent = (summary.gainCents / summary.valuedCostCents) * 100;
  }
  return summary;
}
