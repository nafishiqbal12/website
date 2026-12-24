import { useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { ArrowRight, Menu, RotateCcw, X } from 'lucide-react';
import '@fontsource-variable/archivo/wdth.css';
import { normalizeAddress } from '../../../supabase/functions/_shared/scanner.ts';
import { useAuth } from '../../lib/auth/useAuth';
import { getAllPosts } from '../../lib/blog';
import { ControlDemo } from './ControlDemo';
import './home.css';

type Navigate = (target: string) => void;

const NAV = [
  ['Scanner', '/scan'],
  ['Services', '/docs/services'],
  ['How we work', '/docs/lifecycle'],
  ['Guides', '/blog'],
  ['Docs', '/docs'],
] as const;

const SERVICES = [
  { verb: 'Build', path: '/docs/services/build', text: 'We set up your cloud, access and release pipeline.', result: 'Any teammate can release, and roll back.' },
  { verb: 'Automate', path: '/docs/services/automate', text: 'We take one repeated task and automate it, with limits.', result: 'A person still approves what cannot be undone.' },
  { verb: 'Operate', path: '/docs/services/operate', text: 'We coordinate releases and incidents with your team.', result: 'Every change has a record and an owner.' },
  { verb: 'Grow', path: '/docs/services/grow', text: 'We connect your content and community to the real product.', result: 'You say only what the product can do.' },
];

const PHASES = [
  { name: 'Understand', we: 'Study your system and goals', you: 'Agree on what "done" means' },
  { name: 'Agree', we: 'Send a proposal with a price', you: 'Accept it, or walk away' },
  { name: 'Build', we: 'Do the work and show the evidence', you: 'Check each acceptance point' },
  { name: 'Observe', we: 'Release, then watch it for 30 days', you: 'Tell us what looks wrong' },
  { name: 'Hand over', we: 'Give you the documents and access', you: 'Run it without us' },
];

const RELEASE_STEPS = [
  { name: 'Push to main', note: 'Only this branch can deploy' },
  { name: 'GitHub Actions', note: 'Short-lived access, no stored AWS keys' },
  { name: 'Container image', note: 'Named after the exact commit' },
  { name: 'Server', note: 'No SSH port is open' },
  { name: 'Health check', note: 'Must pass before we keep it' },
];

function Go({ to, onNavigate, className, children }: { to: string; onNavigate: Navigate; className?: string; children: ReactNode }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(to);
  };
  return <a href={to} onClick={follow} className={className}>{children}</a>;
}

export default function HomePage({ onNavigate }: { onNavigate: Navigate }) {
  const guides = getAllPosts().slice(0, 3);
  return (
    <div className="hx">
      <Header onNavigate={onNavigate} />
      <main>
        <section className="hx-hero hx-wrap">
          <div>
            <h1>Know who can take over your smart contract</h1>
            <p className="hx-lead">Paste a contract address on Base. We show who owns it and whether its code can change.</p>
            <ScanForm onNavigate={onNavigate} />
          </div>
          <ControlDemo />
        </section>

        <section className="hx-wrap hx-section" aria-labelledby="hx-services">
          <div className="hx-intro">
            <h2 id="hx-services">Then we help you fix it</h2>
            <p>BlockWaveLab is a small engineering team for Web3 projects. Choose one area, or combine them.</p>
          </div>
          <ul className="hx-services">
            {SERVICES.map((service) => (
              <li key={service.verb}>
                <Go to={service.path} onNavigate={onNavigate}>
                  <h3>{service.verb}</h3>
                  <p>{service.text}</p>
                  <p className="hx-result">{service.result}</p>
                  <ArrowRight size={26} aria-hidden="true" />
                </Go>
              </li>
            ))}
          </ul>
        </section>

        <section className="hx-dark" aria-labelledby="hx-proof">
          <div className="hx-wrap">
            <div className="hx-intro">
              <h2 id="hx-proof">See how we work before you hire us</h2>
              <p>
                We wrote the release setup for this website in public. If a new version fails its health check, the last good one comes back.{' '}
                <a href="https://github.com/nafishiqbal12/blockwavelab-aws-devops" target="_blank" rel="noopener noreferrer">Read the code on GitHub</a>
              </p>
            </div>
            <div className="hx-release">
              <ol>
                {RELEASE_STEPS.map((step) => <li key={step.name}><strong>{step.name}</strong><span>{step.note}</span></li>)}
              </ol>
              <p className="hx-rollback"><RotateCcw size={18} aria-hidden="true" />If the check fails, the server returns to the last good version</p>
            </div>
          </div>
        </section>

        <section className="hx-wrap hx-section" aria-labelledby="hx-phases">
          <div className="hx-intro">
            <h2 id="hx-phases">You decide at every step</h2>
            <p>You see the price before you commit, and you own everything at the end.</p>
          </div>
          <div className="hx-phases" role="table" aria-label="The five phases of a project">
            <div role="row" className="hx-phase-head"><span role="columnheader">Phase</span><span role="columnheader">What we do</span><span role="columnheader">What you decide</span></div>
            {PHASES.map((phase) => (
              <div role="row" key={phase.name}><strong role="rowheader">{phase.name}</strong><span role="cell">{phase.we}</span><span role="cell" className="hx-you">{phase.you}</span></div>
            ))}
          </div>
          <Go to="/docs/lifecycle" onNavigate={onNavigate} className="hx-more">Read how a project works <ArrowRight size={18} aria-hidden="true" /></Go>
        </section>

        <section className="hx-wrap hx-section hx-guides" aria-labelledby="hx-guides">
          <h2 id="hx-guides">Do it yourself</h2>
          <ul>
            {guides.map((post) => (
              <li key={post.slug}><Go to={`/blog/${post.slug}`} onNavigate={onNavigate}><h3>{post.title}</h3><p>{post.description}</p></Go></li>
            ))}
          </ul>
          <Go to="/blog" onNavigate={onNavigate} className="hx-more">All guides <ArrowRight size={18} aria-hidden="true" /></Go>
        </section>

        <section className="hx-cta" aria-labelledby="hx-cta">
          <div className="hx-wrap">
            <h2 id="hx-cta">What are you about to release?</h2>
            <div>
              <p>Tell us in a few lines. We reply with questions or a proposal. A request costs nothing.</p>
              <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Discuss your project</button>
              <a href="mailto:hello@blockwavelab.com">hello@blockwavelab.com</a>
            </div>
          </div>
        </section>
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}

function ScanForm({ onNavigate }: { onNavigate: Navigate }) {
  const [address, setAddress] = useState('');
  const [error, setError] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeAddress(address);
    setError(!normalized);
    if (normalized) onNavigate(`/scan?address=${normalized}`);
  };
  return (
    <form className="hx-scan" onSubmit={submit} noValidate>
      <label htmlFor="hx-address">Contract address</label>
      <div>
        <input id="hx-address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="0x…" autoComplete="off" spellCheck={false} aria-invalid={error} aria-describedby="hx-address-note" />
        <button type="submit" className="hx-button">Scan contract</button>
      </div>
      <p id="hx-address-note" role={error ? 'alert' : undefined} data-error={error}>
        {error ? 'Enter 0x followed by 40 characters.' : 'Free. No account and no wallet connection.'}
      </p>
    </form>
  );
}

function Logo() {
  return (
    <span className="hx-logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="7" fill="currentColor" /><path d="M6 12q5-5 10 0t10 0M6 20q5-5 10 0t10 0" fill="none" stroke="var(--hx-accent)" strokeWidth="3" strokeLinecap="round" /></svg>
      BlockWaveLab
    </span>
  );
}

function Header({ onNavigate }: { onNavigate: Navigate }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header className="hx-header">
      <div className="hx-wrap">
        <Go to="/" onNavigate={onNavigate}><Logo /></Go>
        <button type="button" className="hx-menu" aria-expanded={open} aria-controls="hx-nav" onClick={() => setOpen(!open)}>{open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}<span className="sr-only">Menu</span></button>
        <nav id="hx-nav" aria-label="Main" data-open={open}>
          {NAV.map(([label, path]) => <Go key={path} to={path} onNavigate={onNavigate}>{label}</Go>)}
          <Go to={user ? '/dashboard' : '/login'} onNavigate={onNavigate} className="hx-login">{user ? 'Dashboard' : 'Log in'}</Go>
        </nav>
      </div>
    </header>
  );
}

function Footer({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <footer className="hx-footer">
      <div className="hx-wrap">
        <Logo />
        <nav aria-label="Footer">
          {NAV.map(([label, path]) => <Go key={path} to={path} onNavigate={onNavigate}>{label}</Go>)}
          <a href="https://twitter.com/Blockwavelab" target="_blank" rel="noopener noreferrer">X</a>
          <a href="https://t.me/Alex_TNH" target="_blank" rel="noopener noreferrer">Telegram</a>
        </nav>
        <p>© {new Date().getFullYear()} BlockWaveLab</p>
      </div>
    </footer>
  );
}
