import { Alert } from '../../components/ui';
import type { ProposalItem, ProposalVersion } from '../../lib/organizations/types';
import { formatAmount, formatDay, isOutOfDate, itemPrice, proposalTotal } from './money';

/** Shows exactly what the customer accepts: the services, their prices, the total and the notes. */
export function ProposalView({ version, items }: { version: ProposalVersion; items: ProposalItem[] }) {
  const total = proposalTotal(version);
  const notes = typeof version.scopeSnapshot.notes === 'string' ? version.scopeSnapshot.notes : '';
  if (total === null) return <Alert tone="warning" title="This proposal has no price">Do not accept it. Ask BlockWaveLab for a new proposal.</Alert>;

  return (
    <div>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-slate-700 text-sm text-slate-400">
            <th scope="col" className="py-2 pr-4 font-medium">Service</th>
            <th scope="col" className="py-2 text-right font-medium">Price</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const price = itemPrice(item);
            return (
              <tr key={item.id} className="border-b border-slate-800 align-top">
                <td className="py-3 pr-4">
                  <span className="block font-medium text-slate-100">{item.serviceName}</span>
                  <span className="block text-sm text-slate-400">{item.offeringName}</span>
                </td>
                <td className="whitespace-nowrap py-3 text-right tabular-nums text-slate-100">{price === null ? 'No price' : formatAmount(price, version.currency)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="py-4 pr-4 font-semibold text-slate-50">Total</th>
            <td className="whitespace-nowrap py-4 text-right text-xl font-semibold tabular-nums text-slate-50">{formatAmount(total, version.currency)}</td>
          </tr>
        </tfoot>
      </table>
      {notes ? <div className="mt-2"><h4 className="font-medium text-slate-100">What is included</h4><p className="mt-1 whitespace-pre-wrap leading-7 text-slate-300 [overflow-wrap:anywhere]">{notes}</p></div> : null}
      <p className="mt-4 text-sm leading-6 text-slate-400">
        One-time price in US dollars. Sales tax may be added at checkout.
        {version.validUntil && version.status !== 'ACCEPTED' ? ` ${isOutOfDate(version) ? 'This offer ended on' : 'You can accept until'} ${formatDay(version.validUntil)}.` : ''}
      </p>
    </div>
  );
}
