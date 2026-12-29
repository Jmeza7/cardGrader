import type { ApiError, CardView, CollectionSummary, CopyView, Sale } from '@card-grader/core';
import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.ts';
import { testDb } from './fixture.ts';

let app: FastifyInstance;
beforeEach(() => {
  app = buildApp(testDb());
});

const get = async <T>(url: string): Promise<T> => {
  const response = await app.inject({ url });
  expect(response.statusCode).toBe(200);
  return response.json<T>();
};

const NEW_COPY = { cardId: 2, purchaseDate: '2025-01-15', purchasePriceCents: 1000 };
const ALL_EIGHTS = { centering: 8, corners: 8, edges: 8, surface: 8 };

async function addCopy(extra: object = {}): Promise<CopyView> {
  const response = await app.inject({ method: 'POST', url: '/api/copies', payload: { ...NEW_COPY, ...extra } });
  expect(response.statusCode).toBe(201);
  return response.json<CopyView>();
}

const importCsv = (payload: string, type = 'text/csv') =>
  app.inject({ method: 'POST', url: '/api/sales/import', headers: { 'content-type': type }, payload });

const grade = (id: number, payload: object) =>
  app.inject({ method: 'PUT', url: `/api/copies/${id}/grade`, payload });

describe('catalog', () => {
  it('lists sets by year', async () => {
    expect(await get('/api/sets')).toEqual([
      { id: 1, code: 'AAA', name: 'First Set', year: 2020, size: 2 },
      { id: 2, code: 'BBB', name: 'Second Set', year: 2022, size: 1 },
    ]);
  });

  it.each([
    ['', ['AAA-001', 'AAA-002', 'BBB-001']],
    ['?setId=1', ['AAA-001', 'AAA-002']],
    ['?q=tester', ['AAA-001', 'AAA-002']],
    ['?q=bbb-0', ['BBB-001']],
    ['?q=%25', ['BBB-001']],
    ['?setId=2&q=tester', []],
    ['?setId=99', []],
  ])('filters cards with "%s"', async (query, codes) => {
    expect((await get<CardView[]>(`/api/cards${query}`)).map((card) => card.code)).toEqual(codes);
  });

  it('rejects an invalid set id', async () => {
    expect((await app.inject('/api/cards?setId=abc')).statusCode).toBe(400);
  });

  it('answers 404 for the sales of an unknown card', async () => {
    expect((await app.inject('/api/cards/99/sales')).statusCode).toBe(404);
  });
});

describe('copies', () => {
  it('creates an ungraded copy with its card', async () => {
    const copy = await addCopy({ notes: 'From a fair' });
    expect(copy).toMatchObject({
      ...NEW_COPY,
      notes: 'From a fair',
      subgrades: null,
      grade: null,
      valuation: { status: 'ungraded' },
      card: { code: 'AAA-002', setName: 'First Set' },
    });
    expect(await get(`/api/copies/${copy.id}`)).toEqual(copy);
    expect(await get('/api/copies')).toEqual([copy]);
  });

  it.each([
    { cardId: 99 },
    { cardId: '2' },
    { purchaseDate: '2025-02-30' },
    { purchaseDate: 'yesterday' },
    { purchasePriceCents: -1 },
    { purchasePriceCents: 10.5 },
    { purchasePriceCents: null },
    { surprise: true },
  ])('rejects a new copy with %j', async (extra) => {
    const response = await app.inject({ method: 'POST', url: '/api/copies', payload: { ...NEW_COPY, ...extra } });
    expect(response.statusCode).toBe(400);
    expect(await get('/api/copies')).toEqual([]);
  });

  it('updates only the fields it receives', async () => {
    const { id } = await addCopy({ notes: 'Old' });
    const response = await app.inject({ method: 'PATCH', url: `/api/copies/${id}`, payload: { notes: 'New' } });
    expect(response.json()).toMatchObject({ ...NEW_COPY, notes: 'New' });
  });

  it('rejects an empty update and an attempt to change the card', async () => {
    const { id } = await addCopy();
    for (const payload of [{}, { cardId: 1 }]) {
      expect((await app.inject({ method: 'PATCH', url: `/api/copies/${id}`, payload })).statusCode).toBe(400);
    }
  });

  it('deletes a copy once', async () => {
    const { id } = await addCopy();
    const remove = () => app.inject({ method: 'DELETE', url: `/api/copies/${id}` });
    expect((await remove()).statusCode).toBe(204);
    expect((await remove()).statusCode).toBe(404);
    expect((await app.inject(`/api/copies/${id}`)).statusCode).toBe(404);
  });

  it('grades a copy and explains the grade', async () => {
    const { id } = await addCopy();
    const response = await grade(id, { centering: 10, corners: 10, edges: 10, surface: 6 });
    expect(response.json()).toMatchObject({
      grade: { roundedAverage: 9, cap: 7, capped: true, finalGrade: 7 },
      valuation: { status: 'no-sales', grade: 7 },
    });
  });

  it('rejects incomplete or out-of-range subgrades', async () => {
    const { id } = await addCopy();
    const { surface: _, ...incomplete } = ALL_EIGHTS;
    for (const payload of [incomplete, { ...ALL_EIGHTS, edges: 11 }, { ...ALL_EIGHTS, edges: 7.5 }]) {
      expect((await grade(id, payload)).statusCode).toBe(400);
    }
    expect((await grade(999, ALL_EIGHTS)).statusCode).toBe(404);
  });
});

describe('sales and valuation', () => {
  const CSV = [
    'date,card,grade,price',
    '2025-01-01,AAA-002,8,10.00',
    '2025-02-01,AAA-002,8,20.00',
    '2025-03-01,aaa-002,8,15.00',
    '2025-03-01,AAA-002,9,90.00',
  ].join('\n');

  it('values copies from imported sales', async () => {
    const { id } = await addCopy();
    await grade(id, ALL_EIGHTS);
    await addCopy({ purchasePriceCents: 7000 });

    const response = await importCsv(CSV);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ imported: 4 });

    expect((await get<CopyView>(`/api/copies/${id}`)).valuation).toMatchObject({
      status: 'valued',
      valueCents: 1500,
      gainCents: 500,
    });
    expect(await get<CollectionSummary>('/api/collection/summary')).toMatchObject({
      totalCopies: 2,
      valuedCopies: 1,
      ungradedCopies: 1,
      totalCostCents: 8000,
      valuedCostCents: 1000,
      totalValueCents: 1500,
      gainPercent: 50,
    });
    expect((await get<Sale[]>('/api/cards/2/sales')).map((s) => s.date)).toEqual([
      '2025-03-01',
      '2025-03-01',
      '2025-02-01',
      '2025-01-01',
    ]);
  });

  it('imports nothing when any line is wrong, and lists the errors in order', async () => {
    const response = await importCsv(`${CSV}\n2025-01-01,ZZZ-001,8,5\n2025-01-01,AAA-002,12,5`);
    expect(response.statusCode).toBe(422);
    expect(response.json<ApiError>().rowErrors).toEqual([
      { line: 6, message: 'Unknown card "ZZZ-001"' },
      { line: 7, message: 'Invalid grade "12", use a whole number from 1 to 10' },
    ]);
    expect(await get('/api/cards/2/sales')).toEqual([]);
  });

  it('rejects an empty file and a body that is not CSV', async () => {
    expect((await importCsv('\n')).statusCode).toBe(422);
    expect((await importCsv('{}', 'application/json')).statusCode).toBe(415);
  });
});
