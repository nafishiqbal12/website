import type { ComponentType } from 'react';
import { ArrowRight } from 'lucide-react';
import { DOC_PAGES, type DocPage } from '../docs/content';
import { Closing } from '../site/Closing';
import { Go, type Navigate } from '../site/Go';
import { ClaimsFigure, RecordFigure, ReleaseFigure, TriageFigure } from './figures';

export type ServiceKey = 'build' | 'automate' | 'operate' | 'grow';

const SERVICES: Record<ServiceKey, { name: string; title: string; lead: string; guide: [string, string]; closing: string; Figure: ComponentType }> = {
  build: {
    name: 'Build',
    title: 'Releases that anyone on your team can run',
    lead: 'We set up your cloud, access and release pipeline. A bad version can go back, and no release waits for one person.',
    guide: ['Is your project ready to deploy?', '/blog/web3-deployment-readiness-for-growing-projects'],
    closing: 'What slows your releases down?',
    Figure: ReleaseFigure,
  },
  automate: {
    name: 'Automate',
    title: 'Automate the routine, keep the decisions',
    lead: 'We take one repeated task and automate it. You decide what the automation can touch and when a person must approve.',
    guide: ['Read our guides on automation', '/blog/tag/AUTOMATE'],
    closing: 'Which task do you repeat every week?',
    Figure: TriageFigure,
  },
  operate: {
    name: 'Operate',
    title: 'Every release has a plan, a record and an owner',
    lead: 'We coordinate your releases and incidents with your team. When someone asks what changed, the answer is written down.',
    guide: ['Read our guides on operations', '/blog/tag/OPERATE'],
    closing: 'What broke in your last release?',
    Figure: RecordFigure,
  },
  grow: {
    name: 'Grow',
    title: 'Say only what your product can prove',
    lead: 'We connect your content and community work to the real state of the product, so users can check what you tell them.',
    guide: ['Read our guides on community', '/blog/tag/GROW'],
    closing: 'What do your users ask most?',
    Figure: ClaimsFigure,
  },
};

function listItems(page: DocPage, heading: string) {
  const block = page.blocks.find((item) => item.type === 'list' && item.heading === heading);
  return block?.type === 'list' ? block.items : [];
}

/** The service facts come from the docs, so both places always say the same thing. */
export default function ServicePage({ service, onNavigate }: { service: ServiceKey; onNavigate: Navigate }) {
  const { name, title, lead, guide, closing, Figure } = SERVICES[service];
  const offers = DOC_PAGES.filter((page) => page.pillar === name.toUpperCase());
  const collect = (heading: string) => [...new Set(offers.flatMap((page) => listItems(page, heading)))];

  return (
    <div className="hx">
      <section className="hx-hero hx-wrap">
        <div>
          <nav className="hx-kinds" aria-label="Services">
            {(Object.keys(SERVICES) as ServiceKey[]).map((key) => <Go key={key} to={`/${key}`} current={key === service} onNavigate={onNavigate}>{SERVICES[key].name}</Go>)}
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

      <section className="hx-wrap hx-section" aria-labelledby="service-result">
        <div className="hx-intro"><h2 id="service-result">What you get</h2></div>
        {offers.map((offer) => (
          <div key={offer.path} className="hx-offer">
            <div>
              <h3>{offer.title}</h3>
              <p>{offer.summary}</p>
              <Go to={offer.path} onNavigate={onNavigate} className="hx-more">See the steps <ArrowRight size={18} aria-hidden="true" /></Go>
            </div>
            <ul className="hx-list">{listItems(offer, 'What you get').map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        ))}
      </section>

      <section className="hx-dark">
        <div className="hx-wrap hx-two">
          <div><h2>What we need from you</h2><ul className="hx-list">{collect('What we need from you').map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h2>What is not included</h2><ul className="hx-list">{collect('What is not included').map((item) => <li key={item}>{item}</li>)}</ul></div>
        </div>
      </section>

      <Closing title={closing} onNavigate={onNavigate} />
    </div>
  );
}
