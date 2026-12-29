import type { CollectionSummary, CopyView } from '@card-grader/core';
import { Link } from 'react-router';
import { useApi } from '../api.ts';
import { Gain } from '../components/Gain.tsx';
import { Loading } from '../components/Loading.tsx';
import { SalesImport } from '../components/SalesImport.tsx';
import { formatDate, formatMoney, formatPercent } from '../format.ts';

export function Collection() {
  const copies = useApi<CopyView[]>('/copies');
  const summary = useApi<CollectionSummary>('/collection/summary');
  const error = copies.error ?? summary.error;
  const reload = () => {
    copies.reload();
    summary.reload();
  };

  return (
    <>
      <title>My collection · Card Grader</title>
      <h1>My collection</h1>
      {error !== null || copies.data === null || summary.data === null ? (
        <Loading error={error} onRetry={reload} />
      ) : (
        <>
          {copies.data.length === 0 ? (
            <div className="empty">
              <p>You have no copies yet. Find a card in the catalog and choose “Add copy”.</p>
              <Link to="/catalog">Go to the catalog</Link>
            </div>
          ) : (
            <>
              <Totals summary={summary.data} />
              <CopiesTable copies={copies.data} />
            </>
          )}
          <SalesImport onImported={reload} />
        </>
      )}
    </>
  );
}

function Totals({ summary }: { summary: CollectionSummary }) {
  const { ungradedCopies, noSalesCopies, totalCopies, valuedCopies } = summary;
  const reasons = [
    ungradedCopies > 0 && `${ungradedCopies} not graded yet`,
    noSalesCopies > 0 && `${noSalesCopies} without sales at their grade`,
  ].filter((reason) => reason !== false);

  return (
    <div className="totals">
      <dl>
        <div>
          <dt>Estimated value</dt>
          <dd>{formatMoney(summary.totalValueCents)}</dd>
        </div>
        <div>
          <dt>Paid for those copies</dt>
          <dd>{formatMoney(summary.valuedCostCents)}</dd>
        </div>
        <div>
          <dt>Gain or loss</dt>
          <dd>
            <Gain cents={summary.gainCents} />
            {summary.gainPercent !== null && ` (${formatPercent(summary.gainPercent)})`}
          </dd>
        </div>
      </dl>
      <p>
        {reasons.length === 0
          ? `Covers all ${totalCopies} copies.`
          : `Covers ${valuedCopies} of ${totalCopies} copies. Left out: ${reasons.join(' and ')}.`}{' '}
        You paid {formatMoney(summary.totalCostCents)} for the whole collection.
      </p>
    </div>
  );
}

function CopiesTable({ copies }: { copies: CopyView[] }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col" className="wide-only">
              Code
            </th>
            <th scope="col">Card</th>
            <th scope="col" className="number">
              Grade
            </th>
            <th scope="col" className="wide-only">
              Purchased
            </th>
            <th scope="col" className="number wide-only">
              Paid
            </th>
            <th scope="col" className="number">
              Value
            </th>
            <th scope="col" className="number">
              Gain or loss
            </th>
          </tr>
        </thead>
        <tbody>
          {copies.map(({ id, card, grade, valuation, purchaseDate, purchasePriceCents }) => (
            <tr key={id}>
              <td className="code wide-only">{card.code}</td>
              <th scope="row">
                <Link to={`/collection/${id}`}>{card.name}</Link>
              </th>
              <td className="number">{grade ? grade.finalGrade : <span className="muted">Not graded</span>}</td>
              <td className="nowrap wide-only">{formatDate(purchaseDate)}</td>
              <td className="number wide-only">{formatMoney(purchasePriceCents)}</td>
              {valuation.status === 'valued' ? (
                <>
                  <td className="number">{formatMoney(valuation.valueCents)}</td>
                  <td className="number">
                    <Gain cents={valuation.gainCents} />
                  </td>
                </>
              ) : (
                <td className="number muted" colSpan={2}>
                  {valuation.status === 'ungraded' ? 'Needs a grade' : 'No sales at this grade'}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
