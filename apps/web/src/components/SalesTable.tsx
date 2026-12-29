import type { Sale } from '@card-grader/core';
import { formatDate, formatMoney } from '../format.ts';

export function SalesTable({ sales, label }: { sales: Sale[]; label: string }) {
  return (
    <table aria-label={label}>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col" className="number">
            Grade
          </th>
          <th scope="col" className="number">
            Price
          </th>
        </tr>
      </thead>
      <tbody>
        {sales.map((sale) => (
          <tr key={sale.id}>
            <td>{formatDate(sale.date)}</td>
            <td className="number">{sale.grade}</td>
            <td className="number">{formatMoney(sale.priceCents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
