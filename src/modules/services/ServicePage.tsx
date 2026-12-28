import type { ComponentType } from 'react';
import { ArrowRight } from 'lucide-react';
import { DOC_PAGES, type DocPage } from '../docs/content';
import { OfferCards } from '../offers/OfferCards';
import { money, PLANS, type ServiceKey } from '../offers/offers';
import { Closing } from '../site/Closing';
import { Go, type Navigate } from '../site/Go';
import { ClaimsFigure, RecordFigure, ReleaseFigure, TriageFigure } from './figures';
import { SERVICE_KEYS, SERVICES } from './services';

const FIGURES: Record<ServiceKey, ComponentType> = { build: ReleaseFigure, automate: TriageFigure, operate: RecordFigure, grow: ClaimsFigure };

function listItems(page: DocPage, heading: string) {
  const block = page.blocks.find((item) => item.type === 'list' && item.heading === heading);
  return block?.type === 'list' ? block.items : [];
}

/** The steps, needs and limits come from the docs, so both places always say the same thing. */
export default function ServicePage({ service, onNavigate }: { service: ServiceKey; onNavigate: Navigate }) {
  const { name, title, lead, signs, questions, guide, closing } = SERVICES[service];
  const Figure = FIGURES[service];
  const pages = DOC_PAGES.filter((page) => page.pillar === name.toUpperCase());
  const collect = (heading: string) => [...new Set(pages.flatMap((page) => listItems(page, heading)))];
  const main = pages[pages.length - 1];
  const run = main.blocks.find((block) => block.type === 'steps');
  const steps = run?.type === 'steps' ? run.items : [];

  return (
    <div className="hx">
      <section className="hx-hero hx-wrap">
        <div>
          <nav className="hx-kinds" aria-label="Services">
            {SERVICE_KEYS.map((key) => <Go key={key} to={`/${key}`} current={key === service} onNavigate={onNavigate}>{SERVICES[key].name}</Go>)}
          </nav>
          <h1>{title}</h1>
          <p className="hx-lead">{lead}</p>
          <div className="hx-actions">
            <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Discuss your project</button>
            <Go to={guide[1]} onNavigate={onNavigate}>{guide[0]}</Go>
          </div>
        </div>
        <Figure key={service} />
      </section>

      <section className="hx-wrap hx-section" aria-labelledby="service-signs">
        <h2 id="service-signs">You need this when</h2>
        <ul className="hx-signs">{signs.map((sign) => <li key={sign.title}><h3>{sign.title}</h3><p>{sign.text}</p></li>)}</ul>
      </section>

      <section className="hx-wrap" aria-labelledby="service-offers">
        <div className="hx-intro"><h2 id="service-offers">What you can order</h2><p>Start small, or go straight to the job you need. You see the final price before you accept.</p></div>
        <OfferCards service={service} onNavigate={onNavigate} />
        <p className="hx-plan-note">Do you need this every month? A plan starts at {money(PLANS[0].price)} for {PLANS[0].hours} hours, with a 7-day money-back guarantee. <Go to="/pricing" onNavigate={onNavigate} className="font-semibold underline underline-offset-4">See the plans</Go></p>
      </section>

      <section className="hx-wrap hx-section" aria-labelledby="service-steps">
        <h2 id="service-steps">How the work runs</h2>
        <ol className="hx-steps">{steps.map((step) => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
        <Go to={main.path} onNavigate={onNavigate} className="hx-more mt-8">Every detail in the docs <ArrowRight size={18} aria-hidden="true" /></Go>
      </section>

      <section className="hx-dark">
        <div className="hx-wrap hx-two">
          <div><h2>What we need from you</h2><ul className="hx-list">{collect('What we need from you').map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h2>What is not included</h2><ul className="hx-list">{collect('What is not included').map((item) => <li key={item}>{item}</li>)}</ul></div>
        </div>
      </section>

      <section className="hx-wrap hx-section" aria-labelledby="service-questions">
        <div className="hx-intro"><h2 id="service-questions">Questions about {name}</h2></div>
        <div className="hx-questions">{questions.map((item) => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div>
      </section>

      <Closing title={closing} onNavigate={onNavigate} />
    </div>
  );
}
