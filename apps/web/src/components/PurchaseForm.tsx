import { parsePrice } from '@card-grader/core';
import { useId, useState, type FormEvent } from 'react';
import { errorMessage, type PurchaseDetails } from '../api.ts';

interface Props {
  initial: PurchaseDetails | { purchaseDate: string };
  submitLabel: string;
  onSubmit: (details: PurchaseDetails) => Promise<void>;
  onCancel: () => void;
}

/** Purchase date, price and notes: used to add a copy and to edit one. */
export function PurchaseForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const id = useId();
  const [date, setDate] = useState(initial.purchaseDate);
  const [price, setPrice] = useState(
    'purchasePriceCents' in initial ? (initial.purchasePriceCents / 100).toFixed(2) : '',
  );
  const [notes, setNotes] = useState('notes' in initial ? initial.notes : '');
  const [priceError, setPriceError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const purchasePriceCents = parsePrice(price);
    if (purchasePriceCents === null) {
      setPriceError('Enter an amount like 12.50, without symbols');
      return;
    }
    setPriceError(null);
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ purchaseDate: date, purchasePriceCents, notes: notes.trim() });
    } catch (reason) {
      setError(errorMessage(reason));
      setSaving(false);
    }
  }

  return (
    <form className="purchase-form" onSubmit={(event) => void submit(event)}>
      <div className="field">
        <label htmlFor={`${id}-date`}>Purchase date</label>
        <input id={`${id}-date`} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-price`}>Price paid (USD)</label>
        <input
          id={`${id}-price`}
          inputMode="decimal"
          autoComplete="off"
          required
          autoFocus
          value={price}
          aria-invalid={priceError !== null}
          aria-describedby={priceError ? `${id}-price-error` : undefined}
          onChange={(e) => setPrice(e.target.value)}
        />
        {priceError && (
          <p id={`${id}-price-error`} className="field-error">
            {priceError}
          </p>
        )}
      </div>
      <div className="field field-wide">
        <label htmlFor={`${id}-notes`}>Notes (optional)</label>
        <textarea
          id={`${id}-notes`}
          rows={2}
          maxLength={2000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      {error && (
        <p className="field-error field-wide" role="alert">
          {error}
        </p>
      )}
      <div className="actions field-wide">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}
