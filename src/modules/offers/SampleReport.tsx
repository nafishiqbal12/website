import { ArrowRight } from 'lucide-react';
import { Closing } from '../site/Closing';
import { Go, type Navigate } from '../site/Go';
import { CONTROL_CHECK, priceText } from './offers';

const CONTRACT = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

// Read from the Base network at block 74,771,806 on 24 December 2026.
const ROLES = [
  { role: 'Proxy admin', can: 'Replace the code of the contract', address: '0x4fc7850364958d97b4d3f5a08f79db2493f8ca44', kind: 'Single address', weight: 'Highest' },
  { role: 'Owner', can: 'Give every other role to a new address, except the proxy admin', address: '0x3abd6f64a422225e61e435bae41db12096106df7', kind: 'Single address', weight: 'Highest' },
  { role: 'Master minter', can: 'Choose who can create new tokens, and how many', address: '0x2230393edad0299b7e7b59f20aa856cd1bed52e1', kind: 'Contract', weight: 'High' },
  { role: 'Pauser', can: 'Stop all transfers', address: '0xd3571b3bc51cecff49194ad67afffc648d5e07b4', kind: 'Single address', weight: 'High' },
  { role: 'Blacklister', can: 'Block one account from using the token', address: '0x1f2e3a640175d20ac31ed523b6733b977173e277', kind: 'Single address', weight: 'Medium' },
];

const FINDINGS = [
  { title: 'The code can be changed', text: 'USDC uses a proxy. The proxy admin can point it to new code, which could change every rule of the token.' },
  { title: 'The powers are split', text: 'Five roles use five different addresses. A mistake with one of them does not give away the others. This is good practice.' },
  { title: 'The two strongest roles are single addresses', text: 'The network shows no multisig and no delay for the proxy admin or the owner. It cannot show how the keys are kept. A company can split a key or keep it in special hardware, and that is invisible here.' },
  { title: 'The token is not paused', text: 'The contract reported no pause when we checked.' },
];

const NEXT = [
  'Ask who can sign for the proxy admin and the owner, and how many people must agree.',
  'Put a delay in front of code changes, so that users can see them first.',
  'Watch all five addresses, and alert the team when a role or the code changes.',
];

/** A real check of a public contract, so that people see what they buy. */
export default function SampleReport({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <div className="hx">
      <div className="hx-wrap">
        <div className="hx-page-head">
          <h1>Who controls USDC on Base?</h1>
          <p className="hx-lead">This is a sample of our {CONTROL_CHECK.name}. We used a well-known public contract, so you can check every fact yourself.</p>
          <div className="hx-actions">
            <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Get this for your contract, {priceText(CONTROL_CHECK)}</button>
            <a href={`https://basescan.org/address/${CONTRACT}`} target="_blank" rel="noopener noreferrer">Open the contract on BaseScan</a>
          </div>
        </div>

        <section className="hx-answer" aria-labelledby="report-answer">
          <h2 id="report-answer">The short answer</h2>
          <p>Circle controls it, through five separate roles. Two of them, the proxy admin and the owner, can change almost everything. Neither one shows a multisig or a delay on the network.</p>
        </section>

        <section className="hx-section" aria-labelledby="report-roles">
          <h2 id="report-roles" className="mb-8">Who can do what</h2>
          <div className="hx-roles">
            {ROLES.map((item) => (
              <div key={item.role}>
                <h3>{item.role}</h3>
                <p>{item.can}</p>
                <p><a href={`https://basescan.org/address/${item.address}`} target="_blank" rel="noopener noreferrer" className="hx-address">{item.address.slice(0, 8)}…{item.address.slice(-6)}</a><span>{item.kind}</span></p>
                <p className="hx-weight" data-weight={item.weight}>{item.weight}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-soft">Read from the Base network at block 74,771,806 on 24 December 2026. Roles can change after that. The last column shows how much damage a stolen key could do.</p>
        </section>
      </div>

      <section className="hx-dark">
        <div className="hx-wrap hx-two">
          <div><h2>What we found</h2><ul className="hx-next">{FINDINGS.map((item) => <li key={item.title}><strong>{item.title}</strong>{item.text}</li>)}</ul></div>
          <div><h2>What we would do next</h2><ol className="hx-list">{NEXT.map((item) => <li key={item}>{item}</li>)}</ol></div>
        </div>
      </section>

      <section className="hx-wrap hx-section" aria-labelledby="report-limits">
        <div className="hx-intro">
          <h2 id="report-limits">What this check does not tell you</h2>
          <div>
            <p>It does not look for bugs in the code, so it does not replace a security audit. It uses public data only, and it is not advice to buy or avoid a token. We do not work for Circle, and Circle did not ask for this report.</p>
            <p className="mt-4">The meaning of each role comes from <a href="https://github.com/circlefin/stablecoin-evm/blob/master/doc/tokendesign.md" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">Circle’s own token design document</a>.</p>
            <p className="mt-4">You can do a large part of this yourself. Read <Go to="/blog/who-controls-your-smart-contract" onNavigate={onNavigate} className="font-semibold underline underline-offset-4">how to check who owns a smart contract</Go>.</p>
            <Go to="/scan" onNavigate={onNavigate} className="hx-more">Try the free scanner first <ArrowRight size={18} aria-hidden="true" /></Go>
          </div>
        </div>
      </section>

      <Closing title="Who controls your contract?" onNavigate={onNavigate} />
    </div>
  );
}
