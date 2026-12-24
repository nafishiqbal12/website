import { OFFERS, priceText } from '../modules/offers/offers';
import { Closing } from '../modules/site/Closing';
import { Go, type Navigate } from '../modules/site/Go';

const STEPS = [
  { name: 'Request', pay: 'Nothing', what: 'You tell us what you need. We ask questions.' },
  { name: 'Proposal', pay: 'Nothing', what: 'You see a price for each service and the total.' },
  { name: 'Agreement', pay: 'The agreed amount', what: 'It has the payment schedule and the terms. You read it before you accept.' },
  { name: 'Work', pay: 'Never more than the total', what: 'If the scope changes, we agree on a new proposal first.' },
];

const RAISES = ['More environments, networks or systems', 'Missing documents or access', 'Sensitive data and extra approvals', 'A fixed launch date that is close'];
const LOWERS = ['One clear problem to solve first', 'One person who can approve the scope', 'A working test environment', 'A recent example of what goes wrong'];

const QUESTIONS = [
  { question: 'Why are these starting prices?', answer: 'They cover the scope in the list, for one app or one contract. A larger scope costs more, and you see the final price in the proposal.' },
  { question: 'Why are your prices low?', answer: 'We are new to client DevOps work and have few public references. Small jobs at a fair price let you test us first. Prices will go up as our references grow.' },
  { question: 'Is ongoing service included?', answer: 'No. A project ends with a handover after 30 days of observation. Ongoing service is optional, with its own scope and price.' },
  { question: 'What about taxes, refunds and cancellation?', answer: 'These terms are in your agreement. Ask us before you accept if anything is unclear.' },
  { question: 'Do you guarantee uptime?', answer: 'No. Coverage and response times apply only if your agreement includes them.' },
];

export default function PricingPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <div className="hx">
      <div className="hx-wrap">
        <div className="hx-page-head">
          <h1>You see the price before you commit</h1>
          <p className="hx-lead">These are fixed starting prices for small, clear jobs. A request is free and does not commit you to anything.</p>
          <div className="hx-actions">
            <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Ask for a proposal</button>
            <Go to="/docs/payments" onNavigate={onNavigate}>How payments work</Go>
          </div>
        </div>
        <h2 className="sr-only">Prices</h2>
        <ul className="hx-prices">
          {OFFERS.map((offer) => (
            <li key={offer.id}>
              <h3>{offer.name}</h3>
              <p>{offer.result} <span>{offer.monthly ? 'Stop at the end of any month.' : `About ${offer.time}.`}</span>{offer.id === 'control-check' ? <> <Go to="/sample-report" onNavigate={onNavigate} className="font-semibold underline underline-offset-4">Read a sample</Go></> : null}</p>
              <strong>{offer.id === 'control-check' || offer.monthly ? '' : 'From '}{priceText(offer)}</strong>
            </li>
          ))}
        </ul>
        <h2 className="mb-8 mt-24">When you pay</h2>
        <div className="hx-phases" role="table" aria-label="What you pay at each step">
          <div role="row" className="hx-phase-head"><span role="columnheader">Step</span><span role="columnheader">What happens</span><span role="columnheader">What you pay</span></div>
          {STEPS.map((step) => <div role="row" key={step.name}><strong role="rowheader">{step.name}</strong><span role="cell">{step.what}</span><span role="cell" className="hx-you">{step.pay}</span></div>)}
        </div>
      </div>

      <section className="hx-wrap hx-section hx-two">
        <div><h2>What raises the price</h2><ul className="hx-list">{RAISES.map((item) => <li key={item}>{item}</li>)}</ul></div>
        <div><h2>What lowers it</h2><ul className="hx-list">{LOWERS.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </section>

      <section className="hx-wrap hx-section hx-guides" aria-labelledby="pricing-questions">
        <div className="hx-intro"><h2 id="pricing-questions">Questions about price</h2></div>
        <div className="hx-questions">
          {QUESTIONS.map((item) => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
        </div>
      </section>

      <Closing title="Which job comes first?" onNavigate={onNavigate} />
    </div>
  );
}
