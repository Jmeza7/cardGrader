import { describe, expect, it } from 'vitest';
import { parseSalesCsv } from '../src/index.ts';

const HEADER = 'date,card,grade,price';
const GOOD = '2025-03-01,EMB-012,8,12.50';
const GOOD_ROW = { date: '2025-03-01', cardCode: 'EMB-012', grade: 8, priceCents: 1250 };

describe('parseSalesCsv', () => {
  it('parses valid rows', () => {
    expect(parseSalesCsv(`${HEADER}\n${GOOD}\n2025-03-02,TID-001,10,300\n`)).toEqual({
      rows: [
        { line: 2, ...GOOD_ROW },
        { line: 3, date: '2025-03-02', cardCode: 'TID-001', grade: 10, priceCents: 30000 },
      ],
      errors: [],
    });
  });

  it('accepts a BOM, CRLF, quotes, spaces and any header or card case', () => {
    const text = '\uFEFFDate, Card ,"Grade",PRICE\r\n"2025-03-01", emb-012 ,"8" , 12.50\r\n';
    expect(parseSalesCsv(text)).toEqual({ rows: [{ line: 2, ...GOOD_ROW }], errors: [] });
  });

  it('skips blank lines but keeps real line numbers', () => {
    expect(parseSalesCsv(`\n${HEADER}\n\n${GOOD}`).rows[0]?.line).toBe(4);
  });

  it.each(['', '  \n\n', '\uFEFF'])('rejects an empty file (%j)', (text) => {
    expect(parseSalesCsv(text).errors).toEqual([{ line: 1, message: 'The file is empty' }]);
  });

  it('rejects a file with only a header', () => {
    expect(parseSalesCsv(HEADER).errors).toEqual([{ line: 1, message: 'The file has no sales' }]);
  });

  it.each([GOOD, 'card,date,grade,price', 'date;card;grade;price', 'date,card,grade'])(
    'rejects the header "%s"',
    (header) => {
      const { rows, errors } = parseSalesCsv(`${header}\n${GOOD}`);
      expect(rows).toEqual([]);
      expect(errors).toEqual([{ line: 1, message: 'The header must be "date,card,grade,price"' }]);
    },
  );

  it('reports every problem with its line and still returns the good rows', () => {
    const { rows, errors } = parseSalesCsv(
      [HEADER, '2025-02-30,nope,11,-3', GOOD, '2025-03-01,EMB-012,8'].join('\n'),
    );
    expect(rows).toHaveLength(1);
    expect(errors.map((e) => e.line)).toEqual([2, 2, 2, 2, 4]);
    expect(errors.at(-1)?.message).toBe('Expected 4 columns, found 3');
  });

  it.each(['8.5', '0', '11', '', 'mint'])('rejects grade "%s"', (grade) => {
    expect(parseSalesCsv(`${HEADER}\n2025-03-01,EMB-012,${grade},5`).errors[0]?.message).toMatch(/^Invalid grade/);
  });

  it.each(['0', '0.00', '-1', '$5', ''])('rejects price "%s"', (price) => {
    expect(parseSalesCsv(`${HEADER}\n2025-03-01,EMB-012,8,${price}`).errors[0]?.message).toMatch(/^Invalid price/);
  });

  it('rejects unclosed and misplaced quotes', () => {
    const { errors } = parseSalesCsv(`${HEADER}\n"2025-03-01,EMB-012,8,5\n2025-03-01,EM"B-012,8,5`);
    expect(errors).toEqual([
      { line: 2, message: 'Misplaced or unclosed quote' },
      { line: 3, message: 'Misplaced or unclosed quote' },
    ]);
  });
});
