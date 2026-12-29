import fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import type { Db } from './db.ts';
import { catalogRoutes } from './routes/catalog.ts';
import { copyRoutes } from './routes/copies.ts';
import { salesRoutes } from './routes/sales.ts';

/** Builds the API on top of an open database, without listening on a port. */
export function buildApp(db: Db, options: Pick<FastifyServerOptions, 'logger'> = {}): FastifyInstance {
  const app = fastify({
    ...options,
    // Reject wrong types and unknown fields instead of silently fixing them.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });
  catalogRoutes(app, db);
  copyRoutes(app, db);
  salesRoutes(app, db);
  return app;
}
