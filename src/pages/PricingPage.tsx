import { Check } from 'lucide-react';
import { fullPrice, money, offersFor, PLANS, UNUSED_HOURS } from '../modules/offers/offers';
import { SERVICE_KEYS, SERVICES } from '../modules/services/services';
import { Closing } from '../modules/site/Closing';
import { Go, type Navigate } from '../modules/site/Go';

const STEPS = [
  { name: 'Request', pay: 'Nothing', what: 'You tell us what you need. We ask questions.' },
  { name: 'Proposal', pay: 'Nothing', what: 'You see the price and the total.' },
  { name: 'Agreement', pay: 'A plan: the first month. A project: 30%', what: 'It has the payment schedule and the terms. You read it before you accept.' },
  { name: 'Work', pay: 'Never more than the total', what: 'If the scope changes, we agree on a new proposal first.' },
];

const RAISES = ['More environments, networks or systems', 'Missing documents or access', 'Sensitive data and extra approvals', 'A fixed launch date that is close'];
const LOWERS = ['One clear problem to solve first', 'One person who can approve the scope', 'A working test environment', 'A recent example of what goes wrong'];

const [STARTER, PRO, SCALE] = PLANS;
const QUESTIONS = [
  { question: 'How does the money-back guarantee work?', answer: `It covers your first month, once for each company. Ask within 7 days and we refund you in full, as long as we have used no more than ${STARTER.refundHours} hour on Starter, ${PRO.refundHours} on Pro or ${SCALE.refundHours} on Scale. If we have used more, we refund the hours that are left.` },
  { question: 'Can I get my money back for one-time work?', answer: 'Yes. For a project, you pay 30% in advance. If you do not like the work of the first 7 days, we refund that advance. For a Contract Control Check, we refund the full $150 if the report does not show who controls your contract.' },
  { question: 'Can I cancel a plan?', answer: 'Yes, at any time. You do not pay for the next month.' },
  { question: 'What can I use the hours for?', answer: 'Any of our work: releases, fixes, automation, records, or content and community. You choose the task, and we tell you how many hours it needs before we start.' },
  { question: 'What happens to hours I do not use?', answer: `${UNUSED_HOURS} If you often have hours left, move to a smaller plan.` },
  { question: 'Why do some one-time prices say "from"?', answer: 'They cover the scope in the list, for one app. A larger scope costs more, and you see the final price in the proposal.' },
  { question: 'How do you set your prices?', answer: 'We compare the published prices of small DevOps, automation and Web3 content providers with the rates in Bangladesh, where we work. Our price is about the middle. We checked it in December 2026.' },
  { question: 'Why should I trust a new team?', answer: 'You do not have to. We are new to client DevOps work and have few public references. That is why every service starts with a $150 check, and why the first month of a plan has a money-back guarantee.' },
  { question: 'What about taxes?', answer: 'They are in your agreement. Ask us before you accept if anything is unclear.' },
  { question: 'Do you guarantee uptime?', answer: 'No. The reply times on this page are for messages on working days. They are not 24/7 support or an uptime promise.' },
];

export default function PricingPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <div className="hx">
      <div className="hx-wrap">
        <div className="hx-page-head">
          <h1><span className="block">Try us for 7&nbsp;days.</span> Not happy? Get your money back.</h1>
          <p className="hx-lead">Pick a DevOps plan for your Web3 team and we start on your first task. If it is not right for you, tell us within 7 days.</p>
        </div>
        <h2 className="sr-only">Monthly plans</h2>
        <ul className="hx-plans">
          <li>
            <h3>Free</h3>
            <p>For anyone who wants to check</p>
            <strong>$0</strong>
            <ul><li><Check size={19} aria-hidden="true" />Unlimited contract scans</li><li><Check size={19} aria-hidden="true" />No account</li></ul>
            <button type="button" className="hx-button" onClick={() => onNavigate('/scan')}>Scan contract</button>
            <small>No payment details and no email needed.</small>
          </li>
          {PLANS.map((plan) => (
            <li key={plan.id} data-best={plan.id === 'pro'}>
              <h3>{plan.name}{plan.id === 'pro' ? <span>Recommended</span> : null}</h3>
              <p>{plan.audience}</p>
              <strong>{money(plan.price)}<small> a month</small></strong>
              <ul>
                <li><Check size={19} aria-hidden="true" />{plan.hours} hours of work each month</li>
                <li><Check size={19} aria-hidden="true" />{plan.reply}</li>
              </ul>
              <button type="button" className="hx-button" onClick={() => onNavigate(`/contact?plan=${plan.id}`)}>Start with {plan.name}</button>
              <small>7-day money-back guarantee. Cancel anytime.</small>
            </li>
          ))}
        </ul>
        <p className="hx-plan-note">{UNUSED_HOURS} You pay nothing on this page. We answer your request, agree on the first task and send an invoice. <Go to="/docs/payments" onNavigate={onNavigate} className="font-semibold underline underline-offset-4">How payments work</Go></p>

        <div className="hx-intro mt-24"><h2>One-time work</h2><p>One job with one price. Every service starts with a $150 check, and you do not need a monthly plan.</p></div>
        <div className="hx-groups">
          {SERVICE_KEYS.map((key) => (
            <section key={key} aria-labelledby={`price-${key}`}>
              <div>
                <h3 id={`price-${key}`}>{SERVICES[key].name}</h3>
                <p>{SERVICES[key].short}</p>
                <Go to={`/${key}`} onNavigate={onNavigate} className="font-semibold underline underline-offset-4">What is included</Go>
              </div>
              <ul>{offersFor(key).map((offer) => <li key={offer.id}><h4>{offer.name}</h4><strong>{fullPrice(offer)}</strong><p>{offer.result} <span>About {offer.time}.</span></p></li>)}</ul>
            </section>
          ))}
        </div>
        <h2 className="mb-8 mt-24">When you pay</h2>
        <div className="hx-phases" role="table" aria-label="What you pay at each step">
          <div role="row" className="hx-phase-head"><span role="columnheader">Step</span><span role="columnheader">What happens</span><span role="columnheader">What you pay</span></div>
          {STEPS.map((step) => <div role="row" key={step.name}><strong role="rowheader">{step.name}</strong><span role="cell">{step.what}</span><span role="cell" className="hx-you">{step.pay}</span></div>)}
        </div>
      </div>

      <section className="hx-wrap hx-section hx-two">
        <div><h2>What raises a project price</h2><ul className="hx-list">{RAISES.map((item) => <li key={item}>{item}</li>)}</ul></div>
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
