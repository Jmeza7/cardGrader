import type { CardSet, CardView, Sale } from '@card-grader/core';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.ts';
import { getCard, listCards, listSets } from '../repositories/catalog.ts';
import { listSalesByCard } from '../repositories/sales.ts';
import { httpError, ID_PARAMS, ID_TEXT, type IdParams } from './http.ts';

export function catalogRoutes(app: FastifyInstance, db: Db): void {
  app.get('/api/sets', (): CardSet[] => listSets(db));

  app.get<{ Querystring: { setId?: string; q?: string } }>(
    '/api/cards',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: { setId: ID_TEXT, q: { type: 'string', maxLength: 100 } },
        },
      },
    },
    ({ query }): CardView[] =>
      listCards(db, { setId: query.setId ? Number(query.setId) : undefined, query: query.q }),
  );

  app.get<{ Params: IdParams }>(
    '/api/cards/:id/sales',
    { schema: { params: ID_PARAMS } },
    ({ params }): Sale[] => {
      const id = Number(params.id);
      if (!getCard(db, id)) throw httpError(404, 'Card not found');
      return listSalesByCard(db, id);
    },
  );
}
