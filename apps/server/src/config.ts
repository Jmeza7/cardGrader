import { join } from 'node:path';

/** Same folder from src/ and from dist/. */
const DEFAULT_DB_PATH = join(import.meta.dirname, '..', 'data', 'card-grader.db');

export const DB_PATH = process.env['CARD_GRADER_DB'] || DEFAULT_DB_PATH;
export const PORT = Number(process.env['PORT'] || 3001);
