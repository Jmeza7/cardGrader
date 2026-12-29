import { parseSalesCsv, type ApiError, type SalesCsvError, type SalesImportResult } from '@card-grader/core';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.ts';
import { listCards } from '../repositories/catalog.ts';
import { insertSales, type NewSale } from '../repositories/sales.ts';

const MAX_CSV_BYTES = 5 * 1024 * 1024;

export function salesRoutes(app: FastifyInstance, db: Db): void {
  app.addContentTypeParser('text/csv', { parseAs: 'string' }, (_request, body, done) => done(null, body));

  app.post('/api/sales/import', { bodyLimit: MAX_CSV_BYTES }, (request, reply): SalesImportResult | ApiError => {
    if (typeof request.body !== 'string') {
      reply.code(415);
      return { statusCode: 415, error: 'Unsupported Media Type', message: 'Send the file as text/csv' };
    }

    const { rows, errors } = parseSalesCsv(request.body);
    const cardIds = new Map(listCards(db).map((card) => [card.code, card.id]));
    const sales: NewSale[] = [];
    const unknownCards: SalesCsvError[] = [];
    for (const { line, cardCode, date, grade, priceCents } of rows) {
      const cardId = cardIds.get(cardCode);
      if (cardId === undefined) unknownCards.push({ line, message: `Unknown card "${cardCode}"` });
      else sales.push({ cardId, date, grade, priceCents });
    }

    const rowErrors = [...errors, ...unknownCards].sort((a, b) => a.line - b.line);
    if (rowErrors.length > 0) {
      reply.code(422);
      return {
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: 'Nothing was imported. Fix these lines and try again.',
        rowErrors,
      };
    }

    insertSales(db, sales);
    return { imported: sales.length };
  });
}
