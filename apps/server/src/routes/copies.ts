import {
  MAX_GRADE,
  MAX_PRICE_CENTS,
  MIN_GRADE,
  SUBGRADE_KEYS,
  summarizeCollection,
  type CollectionSummary,
  type CopyView,
  type Subgrades,
} from '@card-grader/core';
import type { FastifyInstance } from 'fastify';
import { getCopyView, listCopyViews } from '../copyViews.ts';
import type { Db } from '../db.ts';
import { getCard } from '../repositories/catalog.ts';
import {
  deleteCopy,
  insertCopy,
  setSubgrades,
  updatePurchaseDetails,
  type NewCopy,
  type PurchaseDetails,
} from '../repositories/copies.ts';
import { assertIsoDate, httpError, ID_PARAMS, type IdParams } from './http.ts';

const DETAILS = {
  purchaseDate: { type: 'string', maxLength: 10 },
  purchasePriceCents: { type: 'integer', minimum: 0, maximum: MAX_PRICE_CENTS },
  notes: { type: 'string', maxLength: 2000 },
} as const;

const CREATE_BODY = {
  type: 'object',
  required: ['cardId', 'purchaseDate', 'purchasePriceCents'],
  additionalProperties: false,
  properties: { cardId: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER }, ...DETAILS },
} as const;

const UPDATE_BODY = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: DETAILS,
} as const;

const SUBGRADE = { type: 'integer', minimum: MIN_GRADE, maximum: MAX_GRADE } as const;
const GRADE_BODY = {
  type: 'object',
  required: SUBGRADE_KEYS,
  additionalProperties: false,
  properties: Object.fromEntries(SUBGRADE_KEYS.map((key) => [key, SUBGRADE])),
} as const;

export function copyRoutes(app: FastifyInstance, db: Db): void {
  const findCopy = (id: number): CopyView => {
    const view = getCopyView(db, id);
    if (!view) throw httpError(404, 'Copy not found');
    return view;
  };

  app.get('/api/copies', (): CopyView[] => listCopyViews(db));

  app.get('/api/collection/summary', (): CollectionSummary => summarizeCollection(listCopyViews(db)));

  app.post<{ Body: Omit<NewCopy, 'notes'> & { notes?: string } }>(
    '/api/copies',
    { schema: { body: CREATE_BODY } },
    ({ body }, reply): CopyView => {
      assertIsoDate(body.purchaseDate);
      if (!getCard(db, body.cardId)) throw httpError(400, 'That card does not exist');
      const id = insertCopy(db, { ...body, notes: body.notes ?? '' });
      reply.code(201);
      return findCopy(id);
    },
  );

  app.get<{ Params: IdParams }>(
    '/api/copies/:id',
    { schema: { params: ID_PARAMS } },
    ({ params }): CopyView => findCopy(Number(params.id)),
  );

  app.patch<{ Params: IdParams; Body: Partial<PurchaseDetails> }>(
    '/api/copies/:id',
    { schema: { params: ID_PARAMS, body: UPDATE_BODY } },
    ({ params, body }): CopyView => {
      const copy = findCopy(Number(params.id));
      if (body.purchaseDate !== undefined) assertIsoDate(body.purchaseDate);
      updatePurchaseDetails(db, copy.id, { ...copy, ...body });
      return findCopy(copy.id);
    },
  );

  app.delete<{ Params: IdParams }>(
    '/api/copies/:id',
    { schema: { params: ID_PARAMS } },
    ({ params }, reply) => {
      if (!deleteCopy(db, Number(params.id))) throw httpError(404, 'Copy not found');
      return reply.code(204).send();
    },
  );

  app.put<{ Params: IdParams; Body: Subgrades }>(
    '/api/copies/:id/grade',
    { schema: { params: ID_PARAMS, body: GRADE_BODY } },
    ({ params, body }): CopyView => {
      const copy = findCopy(Number(params.id));
      setSubgrades(db, copy.id, body);
      return findCopy(copy.id);
    },
  );
}
