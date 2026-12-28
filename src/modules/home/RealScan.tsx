import { Go, type Navigate } from '../site/Go';

export const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

// Read from the Base network at block 76,434,090 on 28 December 2026. Scan again before you change a fact here.
const FACTS = [['Owner', 'Single wallet'], ['Upgradeable', 'Yes, proxy'], ['Paused', 'No']];
const FINDINGS = [
  ['High', 'One wallet is the proxy admin'],
  ['High', 'One wallet is the owner'],
  ['Medium', 'The contract code can probably be changed'],
];

/** A real result, so that visitors see what the scanner gives them. */
export function RealScan({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <section className="hx-real" aria-labelledby="hx-real">
      <h2 id="hx-real">Real scan: USDC on Base</h2>
      <dl>{FACTS.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      <ul>{FINDINGS.map(([level, title]) => <li key={title}><span data-level={level}>{level}</span>{title}</li>)}</ul>
      <p>Block 76,434,090, 28 December 2026. Not a security audit.</p>
      <Go to="/sample-report" onNavigate={onNavigate}>See the full sample report</Go>
    </section>
  );
}
