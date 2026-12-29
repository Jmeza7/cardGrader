import type { CardSet, CardView } from '@card-grader/core';
import { Fragment, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, useApi } from '../api.ts';
import { Loading } from '../components/Loading.tsx';
import { PurchaseForm } from '../components/PurchaseForm.tsx';
import { RarityLabel } from '../components/RarityLabel.tsx';
import { formatInteger, todayIso } from '../format.ts';

export function Catalog() {
  const [params, setParams] = useSearchParams();
  const setId = params.get('setId') ?? '';
  const query = params.get('q') ?? '';
  const sets = useApi<CardSet[]>('/sets');
  const cards = useApi<CardView[]>(`/cards?${new URLSearchParams({ ...(setId && { setId }), q: query })}`);
  const navigate = useNavigate();
  const [addingId, setAddingId] = useState<number | null>(null);

  function setFilter(name: 'setId' | 'q', value: string) {
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  }

  const selectedSet = sets.data?.find((set) => String(set.id) === setId);

  return (
    <>
      <title>Catalog · Card Grader</title>
      <h1>Catalog</h1>

      <div className="toolbar">
        <div className="field">
          <label htmlFor="set-filter">Set</label>
          <select id="set-filter" value={setId} onChange={(event) => setFilter('setId', event.target.value)}>
            <option value="">All sets</option>
            {sets.data?.map((set) => (
              <option key={set.id} value={set.id}>
                {set.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="card-search">Name or code</label>
          <input
            id="card-search"
            type="search"
            maxLength={100}
            value={query}
            onChange={(event) => setFilter('q', event.target.value)}
          />
        </div>
        {cards.data && (
          <p className="result-count" role="status">
            {cards.data.length} {cards.data.length === 1 ? 'card' : 'cards'}
            {selectedSet && ` · released in ${selectedSet.year}, ${selectedSet.size} in the full set`}
          </p>
        )}
      </div>

      {cards.error !== null || cards.data === null ? (
        <Loading error={cards.error} onRetry={cards.reload} />
      ) : cards.data.length === 0 ? (
        <div className="empty">
          <p>No cards match these filters.</p>
          <button type="button" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Card</th>
                <th scope="col" className="wide-only">
                  Set
                </th>
                <th scope="col">Rarity</th>
                <th scope="col" className="number wide-only">
                  Print run
                </th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {cards.data.map((card) => (
                <Fragment key={card.id}>
                  <tr>
                    <td className="code">{card.code}</td>
                    <th scope="row">{card.name}</th>
                    <td className="wide-only">{card.setName}</td>
                    <td>
                      <RarityLabel rarity={card.rarity} />
                    </td>
                    <td className="number wide-only">
                      {card.printRun === null ? 'Unlimited' : formatInteger(card.printRun)}
                    </td>
                    <td className="row-action">
                      <button
                        type="button"
                        aria-expanded={addingId === card.id}
                        aria-label={`Add a copy of ${card.name}`}
                        onClick={() => setAddingId(addingId === card.id ? null : card.id)}
                      >
                        Add copy
                      </button>
                    </td>
                  </tr>
                  {addingId === card.id && (
                    <tr className="expanded">
                      <td colSpan={6}>
                        <PurchaseForm
                          initial={{ purchaseDate: todayIso() }}
                          submitLabel="Add to my collection"
                          onCancel={() => setAddingId(null)}
                          onSubmit={async (details) => {
                            const copy = await api.createCopy(card.id, details);
                            await navigate(`/collection/${copy.id}`);
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
