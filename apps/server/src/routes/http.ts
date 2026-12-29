import { isValidIsoDate } from '@card-grader/core';

/** An error Fastify turns into a JSON response with this status. */
export function httpError(statusCode: number, message: string): Error {
  return Object.assign(new Error(message), { statusCode });
}

export function assertIsoDate(date: string): void {
  if (!isValidIsoDate(date)) throw httpError(400, 'purchaseDate must be a real date like 2025-03-31');
}

/** Ids arrive as text in the URL. */
export const ID_TEXT = { type: 'string', pattern: '^[1-9]\\d{0,14}$' } as const;

export const ID_PARAMS = {
  type: 'object',
  required: ['id'],
  properties: { id: ID_TEXT },
} as const;

export interface IdParams {
  id: string;
}
