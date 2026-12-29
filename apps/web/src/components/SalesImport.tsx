import { SALES_CSV_HEADER, type SalesCsvError } from '@card-grader/core';
import { useState, type ChangeEvent } from 'react';
import { api, errorMessage, RequestError } from '../api.ts';

const MAX_ERRORS_SHOWN = 20;

type Status =
  | { kind: 'idle' }
  | { kind: 'importing' }
  | { kind: 'done'; imported: number; fileName: string }
  | { kind: 'failed'; message: string; rowErrors: SalesCsvError[] };

/** Uploads a CSV of reference sales as soon as a file is chosen. */
export function SalesImport({ onImported }: { onImported: () => void }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setStatus({ kind: 'importing' });
    try {
      const { imported } = await api.importSales(await file.text());
      setStatus({ kind: 'done', imported, fileName: file.name });
      onImported();
    } catch (error) {
      setStatus({
        kind: 'failed',
        message: errorMessage(error),
        rowErrors: error instanceof RequestError ? error.rowErrors : [],
      });
    } finally {
      // Lets the user pick the same file again after fixing it.
      input.value = '';
    }
  }

  return (
    <section className="import" aria-labelledby="import-title">
      <h2 id="import-title">Import reference sales</h2>
      <p>
        Choose a CSV file with the header <code>{SALES_CSV_HEADER.join()}</code> and lines like{' '}
        <code>2026-03-14,EMB-012,8,12.50</code>. Importing the same file twice adds its sales twice.
      </p>
      <div className="field">
        <label htmlFor="sales-file">Sales file</label>
        <input
          id="sales-file"
          type="file"
          accept=".csv,text/csv"
          disabled={status.kind === 'importing'}
          onChange={(event) => void importFile(event)}
        />
      </div>
      <div aria-live="polite">
        {status.kind === 'importing' && <p>Importing…</p>}
        {status.kind === 'done' && (
          <p className="notice">
            Imported {status.imported} {status.imported === 1 ? 'sale' : 'sales'} from {status.fileName}. Values are up
            to date.
          </p>
        )}
        {status.kind === 'failed' && (
          <div className="notice notice-error">
            <p>{status.message}</p>
            {status.rowErrors.length > 0 && (
              <ul>
                {status.rowErrors.slice(0, MAX_ERRORS_SHOWN).map((error, index) => (
                  <li key={index}>
                    Line {error.line}: {error.message}
                  </li>
                ))}
                {status.rowErrors.length > MAX_ERRORS_SHOWN && (
                  <li>And {status.rowErrors.length - MAX_ERRORS_SHOWN} more</li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
