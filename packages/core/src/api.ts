import type { GradeBreakdown } from './grading.ts';
import type { SalesCsvError } from './salesCsv.ts';
import type { Card, Copy } from './types.ts';
import type { CopyValuation } from './valuation.ts';

/** Shapes the API returns, shared by the server and the web app. */

export interface CardView extends Card {
  /** Public code, e.g. "EMB-012". */
  code: string;
  setName: string;
}

export interface CopyView extends Copy {
  card: CardView;
  /** Null while the copy is ungraded. */
  grade: GradeBreakdown | null;
  valuation: CopyValuation;
}

export interface SalesImportResult {
  imported: number;
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  /** Only when a sales import is rejected: what to fix, line by line. */
  rowErrors?: SalesCsvError[];
}
