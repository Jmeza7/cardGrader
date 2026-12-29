import { normalizeCardCode } from './cardCode.ts';
import { isValidIsoDate } from './dates.ts';
import { isValidGrade, MAX_GRADE, MIN_GRADE } from './grading.ts';
import { parsePrice } from './money.ts';

export const SALES_CSV_HEADER = ['date', 'card', 'grade', 'price'] as const;

export interface SalesCsvRow {
  /** Line in the file, counting the header as line 1. */
  line: number;
  date: string;
  cardCode: string;
  grade: number;
  priceCents: number;
}

export interface SalesCsvError {
  line: number;
  message: string;
}

export interface SalesCsvResult {
  rows: SalesCsvRow[];
  errors: SalesCsvError[];
}

/** Splits one CSV line, honouring quoted fields. Null when a quote is misplaced. */
function splitLine(line: string): string[] | null {
  const fields: string[] = [];
  let rest = line;
  for (;;) {
    const match = /^\s*(?:"((?:[^"]|"")*)"\s*|([^",]*))(,|$)/.exec(rest);
    if (!match) return null;
    fields.push((match[1]?.replaceAll('""', '"') ?? match[2] ?? '').trim());
    if (match[3] === '') return fields;
    rest = rest.slice(match[0].length);
  }
}

/**
 * Parses a sales file with the header `date,card,grade,price`. Every problem
 * is reported with its line, so the user can fix the file in one go. Whether
 * a card exists is for the caller to check.
 */
export function parseSalesCsv(text: string): SalesCsvResult {
  const rows: SalesCsvRow[] = [];
  const errors: SalesCsvError[] = [];
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);

  let headerSeen = false;
  for (const [index, content] of lines.entries()) {
    if (content.trim() === '') continue;
    const line = index + 1;
    const fields = splitLine(content);

    if (!headerSeen) {
      if (fields?.map((field) => field.toLowerCase()).join() !== SALES_CSV_HEADER.join()) {
        return {
          rows: [],
          errors: [{ line, message: `The header must be "${SALES_CSV_HEADER.join()}"` }],
        };
      }
      headerSeen = true;
      continue;
    }

    if (fields === null) {
      errors.push({ line, message: 'Misplaced or unclosed quote' });
      continue;
    }
    if (fields.length !== SALES_CSV_HEADER.length) {
      errors.push({ line, message: `Expected 4 columns, found ${fields.length}` });
      continue;
    }

    const [date = '', card = '', gradeText = '', priceText = ''] = fields;
    const cardCode = normalizeCardCode(card);
    const grade = /^\d{1,2}$/.test(gradeText) ? Number(gradeText) : Number.NaN;
    const priceCents = parsePrice(priceText);

    const problems: string[] = [];
    if (!isValidIsoDate(date)) problems.push(`Invalid date "${date}", use YYYY-MM-DD`);
    if (cardCode === null) problems.push(`Invalid card "${card}", use a code like EMB-012`);
    if (!isValidGrade(grade)) {
      problems.push(`Invalid grade "${gradeText}", use a whole number from ${MIN_GRADE} to ${MAX_GRADE}`);
    }
    if (priceCents === null || priceCents === 0) {
      problems.push(`Invalid price "${priceText}", use a positive amount like 12.50`);
    }

    if (problems.length > 0 || cardCode === null || priceCents === null) {
      errors.push(...problems.map((message) => ({ line, message })));
    } else {
      rows.push({ line, date, cardCode, grade, priceCents });
    }
  }

  if (!headerSeen) errors.push({ line: 1, message: 'The file is empty' });
  else if (rows.length === 0 && errors.length === 0) {
    errors.push({ line: 1, message: 'The file has no sales' });
  }
  return { rows, errors };
}
