import type { ApiError, CopyView, SalesCsvError, SalesImportResult, Subgrades } from '@card-grader/core';
import { useEffect, useState } from 'react';

/** A failed request, with a message that can be shown to the user. */
export class RequestError extends Error {
  rowErrors: SalesCsvError[];

  constructor(message: string, rowErrors: SalesCsvError[] = []) {
    super(message);
    this.rowErrors = rowErrors;
  }
}

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';

const UNREACHABLE = 'The server is not responding. Check that it is running and try again.';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new RequestError(UNREACHABLE);
  }
  if (response.status === 204) return undefined as T;
  if (response.ok) return (await response.json()) as T;
  // The dev proxy answers with an empty body when the server is down.
  const body = (await response.json().catch(() => null)) as ApiError | null;
  throw new RequestError(body?.message ?? UNREACHABLE, body?.rowErrors);
}

const sendJson = <T>(method: string, path: string, body: unknown): Promise<T> =>
  request<T>(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export interface PurchaseDetails {
  purchaseDate: string;
  purchasePriceCents: number;
  notes: string;
}

export const api = {
  createCopy: (cardId: number, details: PurchaseDetails) =>
    sendJson<CopyView>('POST', '/copies', { cardId, ...details }),
  updateCopy: (id: number, details: PurchaseDetails) => sendJson<CopyView>('PATCH', `/copies/${id}`, details),
  gradeCopy: (id: number, subgrades: Subgrades) => sendJson<CopyView>('PUT', `/copies/${id}/grade`, subgrades),
  deleteCopy: (id: number) => request<void>(`/copies/${id}`, { method: 'DELETE' }),
  importSales: (csv: string) =>
    request<SalesImportResult>('/sales/import', {
      method: 'POST',
      headers: { 'content-type': 'text/csv' },
      body: csv,
    }),
};

/**
 * Loads a path and reloads it when the path changes or `reload` is called.
 * The previous data stays available meanwhile, so the page does not flicker.
 */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    request<T>(path, { signal: controller.signal }).then(
      (result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError(null);
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      },
    );
    return () => controller.abort();
  }, [path, version]);

  return { data, setData, error, reload: () => setVersion((v) => v + 1) };
}
