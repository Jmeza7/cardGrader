import type { CopyValuation, CopyView, Sale } from '@card-grader/core';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, errorMessage, useApi } from '../api.ts';
import { Gain } from '../components/Gain.tsx';
import { GradeForm } from '../components/GradeForm.tsx';
import { Loading } from '../components/Loading.tsx';
import { PurchaseForm } from '../components/PurchaseForm.tsx';
import { RarityLabel } from '../components/RarityLabel.tsx';
import { SalesTable } from '../components/SalesTable.tsx';
import { formatDate, formatInteger, formatMoney } from '../format.ts';

export function CopyDetail() {
  const { id = '' } = useParams();
  // The key starts from scratch when moving from one copy to another.
  return <CopyPage key={id} id={id} />;
}

function CopyPage({ id }: { id: string }) {
  const { data: copy, setData: setCopy, error, reload } = useApi<CopyView>(`/copies/${encodeURIComponent(id)}`);
  const back = (
    <Link to="/collection" className="back">
      Back to my collection
    </Link>
  );

  if (error !== null || copy === null) {
    return (
      <>
        <title>Copy · Card Grader</title>
        {back}
        <Loading error={error} onRetry={reload} />
      </>
    );
  }

  const { card } = copy;
  return (
    <>
      <title>{`${card.name} · Card Grader`}</title>
      {back}
      <div className="card-heading">
        <h1>{card.name}</h1>
        <p>
          <span>
            {card.code}, {card.setName}
          </span>
          <RarityLabel rarity={card.rarity} />
          <span>{card.printRun === null ? 'Unlimited print run' : `Print run of ${formatInteger(card.printRun)}`}</span>
        </p>
      </div>
      <div className="detail">
        <div>
          <section>
            <h2>Grade</h2>
            <GradeForm
              saved={copy.subgrades}
              onSave={async (subgrades) => setCopy(await api.gradeCopy(copy.id, subgrades))}
            />
          </section>
          <Purchase copy={copy} onChange={setCopy} />
        </div>
        <section>
          <h2>Estimated value</h2>
          <Valuation valuation={copy.valuation} />
          <AllSales cardId={card.id} />
        </section>
      </div>
    </>
  );
}

function Valuation({ valuation }: { valuation: CopyValuation }) {
  if (valuation.status === 'ungraded') {
    return <p>Grade this copy to estimate its value from sales at the same grade.</p>;
  }
  if (valuation.status === 'no-sales') {
    return (
      <p>
        There are no recorded sales of this card at grade {valuation.grade}, so it has no estimated value. You can
        import sales from <Link to="/collection">my collection</Link>.
      </p>
    );
  }
  const { valueCents, gainCents, grade, referenceSales } = valuation;
  return (
    <>
      <p className="value">
        <strong>{formatMoney(valueCents)}</strong>
        <span>
          <Gain cents={gainCents} /> against the price paid
        </span>
      </p>
      <p>
        {referenceSales.length === 1
          ? `The only recorded sale at grade ${grade}.`
          : `Median of the latest ${referenceSales.length} sales at grade ${grade}.`}
      </p>
      <SalesTable sales={referenceSales} label="Sales used for the estimate" />
    </>
  );
}

function AllSales({ cardId }: { cardId: number }) {
  const { data: sales, error, reload } = useApi<Sale[]>(`/cards/${cardId}/sales`);
  if (error !== null) return <Loading error={error} onRetry={reload} />;
  if (sales === null) return null;
  if (sales.length === 0) return <p className="muted">This card has no recorded sales at any grade.</p>;
  return (
    <details>
      <summary>All recorded sales of this card ({sales.length})</summary>
      <SalesTable sales={sales} label="All recorded sales of this card" />
    </details>
  );
}

function Purchase({ copy, onChange }: { copy: CopyView; onChange: (copy: CopyView) => void }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  async function remove() {
    setDeleting(true);
    setError(null);
    try {
      await api.deleteCopy(copy.id);
      await navigate('/collection', { replace: true });
    } catch (reason) {
      setError(errorMessage(reason));
      setDeleting(false);
    }
  }

  return (
    <section>
      <h2>Purchase</h2>
      {mode === 'edit' ? (
        <PurchaseForm
          initial={copy}
          submitLabel="Save purchase"
          onCancel={() => setMode('view')}
          onSubmit={async (details) => {
            onChange(await api.updateCopy(copy.id, details));
            setMode('view');
          }}
        />
      ) : (
        <>
          <dl className="facts">
            <dt>Date</dt>
            <dd>{formatDate(copy.purchaseDate)}</dd>
            <dt>Price paid</dt>
            <dd>{formatMoney(copy.purchasePriceCents)}</dd>
            <dt>Notes</dt>
            <dd className="notes">{copy.notes || <span className="muted">None</span>}</dd>
          </dl>
          {mode === 'view' ? (
            <div className="actions">
              <button type="button" onClick={() => setMode('edit')}>
                Edit purchase
              </button>
              <button type="button" className="danger" onClick={() => setMode('delete')}>
                Delete copy
              </button>
            </div>
          ) : (
            <div className="notice notice-error" role="group" aria-label="Confirm deletion">
              <p>Delete this copy from your collection? This cannot be undone.</p>
              <div className="actions">
                <button type="button" className="danger" disabled={deleting} onClick={() => void remove()}>
                  {deleting ? 'Deleting…' : 'Delete copy'}
                </button>
                <button type="button" autoFocus disabled={deleting} onClick={() => setMode('view')}>
                  Keep it
                </button>
              </div>
              {error && (
                <p className="field-error" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
