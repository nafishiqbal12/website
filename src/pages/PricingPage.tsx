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
  { question: 'Why is there no price list?', answer: 'Two projects with the same name can need very different work. We price the scope that you agree to, not a package.' },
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
          <p className="hx-lead">We price each project in a proposal. A request is free and does not commit you to anything.</p>
          <div className="hx-actions">
            <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Ask for a proposal</button>
            <Go to="/docs/payments" onNavigate={onNavigate}>How payments work</Go>
          </div>
        </div>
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

      <Closing title="What do you need a price for?" onNavigate={onNavigate} />
    </div>
  );
}
