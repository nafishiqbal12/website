import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Play, RotateCcw } from 'lucide-react';
import { normalizeAddress } from '../watch/scanner';
import { getPostsByTag } from '../../lib/blog';
import { CONTROL_CHECK, fullPrice, offersFor, priceText, type ServiceKey } from '../offers/offers';
import { SERVICE_KEYS, SERVICES } from '../services/services';
import { Closing } from '../site/Closing';
import { Go, type Navigate } from '../site/Go';
import photo from '../site/nafish-iqbal.jpg';
import { Film, FILM_LENGTH } from './Film';
import { RealScan, USDC } from './RealScan';

const TOOLS = ['Base', 'AWS', 'Terraform', 'GitHub Actions', 'Docker'];

/** The problem that brings a visitor to each service, in their words. */
const PROBLEMS: Record<ServiceKey, string> = {
  build: 'Only one person can release',
  automate: 'One task takes hours every week',
  operate: 'Launch day is stressful',
  grow: 'Users ask the same questions again and again',
};

const RELEASE_STEPS = [
  { name: 'Push to main', note: 'Only this branch can deploy' },
  { name: 'GitHub Actions', note: 'Short-lived access, no stored AWS keys' },
  { name: 'Container image', note: 'Named after the exact commit' },
  { name: 'Server', note: 'No SSH port is open' },
  { name: 'Health check', note: 'Must pass before we keep it' },
];

export default function HomePage({ onNavigate }: { onNavigate: Navigate }) {
  const guides = SERVICE_KEYS.flatMap((key) => getPostsByTag(key).slice(0, 1).map((post) => ({ key, post })));
  const filmRef = useRef<HTMLVideoElement>(null);
  const watchFilm = () => {
    const film = filmRef.current;
    if (!film) return;
    void film.play();
    film.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    film.focus({ preventScroll: true });
  };
  return (
    <div className="hx">
        <div className="hx-top">
          <section className="hx-hero hx-wrap">
            <div>
              <p className="hx-eyebrow">Build, automate, operate and grow</p>
              <h1>One small team for the work behind your Web3 product</h1>
              <p className="hx-lead">We set up your releases, automate repeated tasks, run launches and incidents with you, and write what your users need to know.</p>
              <div className="hx-start">
                <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Discuss your project</button>
                <button type="button" className="hx-watch" onClick={watchFilm}>
                  <span><Play size={16} fill="currentColor" aria-hidden="true" /></span>Watch how it works <small>{FILM_LENGTH}</small>
                </button>
              </div>
            </div>
            <section className="hx-real hx-pick" aria-labelledby="hx-pick">
              <h2 id="hx-pick">Which one sounds like you?</h2>
              <ul>
                {SERVICE_KEYS.map((key) => (
                  <li key={key}>
                    <Go to={`/${key}`} onNavigate={onNavigate}><strong>{PROBLEMS[key]}</strong><span>{SERVICES[key].name}</span><ArrowRight size={20} aria-hidden="true" /></Go>
                  </li>
                ))}
              </ul>
              <p>Each service starts with a {priceText(CONTROL_CHECK)} check, ready in {CONTROL_CHECK.time}.</p>
            </section>
          </section>
        </div>

        <section className="hx-tools" aria-labelledby="hx-tools">
          <div className="hx-wrap">
            <h2 id="hx-tools">Tools we work with</h2>
            <ul>{TOOLS.map((tool) => <li key={tool}>{tool}</li>)}</ul>
          </div>
        </section>

        <section className="hx-wrap hx-section" aria-labelledby="hx-services">
          <div className="hx-intro">
            <h2 id="hx-services">Four services for Web3 teams</h2>
            <p>Take one, or use them together. One team does all of it, so you explain your product only once. Each one starts with a {priceText(CONTROL_CHECK)} check, so you can test us before a larger job.</p>
          </div>
          <ul className="hx-four">
            {SERVICE_KEYS.map((key) => {
              const [first, project] = offersFor(key);
              return (
                <li key={key}>
                  <h3>{SERVICES[key].name}</h3>
                  <p>{SERVICES[key].short}</p>
                  <ul>{SERVICES[key].points.map((point) => <li key={point}><Check size={19} aria-hidden="true" />{point}</li>)}</ul>
                  <dl>
                    <div><dt>{first.name}</dt><dd>{fullPrice(first)}</dd></div>
                    <div><dt>{project.name}</dt><dd>{fullPrice(project)}</dd></div>
                  </dl>
                  <Go to={`/${key}`} onNavigate={onNavigate} className="hx-more">See {SERVICES[key].name} in detail <ArrowRight size={18} aria-hidden="true" /></Go>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="hx-top">
          <section className="hx-hero hx-wrap" aria-labelledby="hx-scanner">
            <div>
              <p className="hx-eyebrow">Free tool</p>
              <h2 id="hx-scanner">Know who can take over your smart contract</h2>
              <p className="hx-lead">Paste a contract address on Base. We show who owns it and whether its code can change.</p>
              <ScanForm onNavigate={onNavigate} />
            </div>
            <RealScan onNavigate={onNavigate} />
          </section>
        </div>

        <section className="hx-wrap hx-section hx-check hx-check-alone" aria-labelledby="hx-check">
          <div>
            <h2 id="hx-check">Start with one small check</h2>
            <p className="hx-lead">Each service has one. You get a written answer to one question, before you pay for a larger job.</p>
            <div className="hx-actions">
              <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Order a check</button>
              <Go to="/sample-report" onNavigate={onNavigate}>Read a real sample report</Go>
            </div>
          </div>
          <dl>
            <div><dt>Price</dt><dd>{priceText(CONTROL_CHECK)}</dd></div>
            <div><dt>Ready in</dt><dd>{CONTROL_CHECK.time}</dd></div>
            <div><dt>Choose</dt><dd>Contract control, automation, release or public claims</dd></div>
          </dl>
        </section>

        <section className="hx-wrap hx-section" aria-labelledby="hx-film">
          <div className="hx-intro">
            <h2 id="hx-film">Understand it in one short film</h2>
            <p>For founders and managers. No technical words: the risk, our four services, what you get from each one and how you get your money back.</p>
          </div>
          <Film videoRef={filmRef} />
        </section>

        <section className="hx-dark" aria-labelledby="hx-proof">
          <div className="hx-wrap">
            <div className="hx-intro">
              <h2 id="hx-proof">See how we work before you hire us</h2>
              <p>
                We wrote the release setup for this website in public. We are now bringing it online on AWS, and we write down what breaks.{' '}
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

        <section className="hx-wrap hx-section hx-person" aria-labelledby="hx-person">
          <img src={photo} alt="Nafish Iqbal" width="440" height="432" loading="lazy" />
          <div>
            <h2 id="hx-person">Talk to the person who does the work</h2>
            <p>I am Nafish Iqbal, a DevOps and cloud engineer in Dhaka. I lead the technical work at ControlKept. I came to DevOps from telecom and networking, so I look for a problem from the network up.</p>
            <p>We started as BlockWaveLab, a Web3 marketing agency. Today the team covers four services, from cloud and releases to content and community.</p>
            <p>Your first job with us is small and has a fixed price. You can check everything we deliver before you commit to more.</p>
            <div className="hx-actions">
              <a href="https://www.linkedin.com/in/nafishiqbal12" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a href="https://github.com/nafishiqbal12" target="_blank" rel="noopener noreferrer">GitHub</a>
            </div>
          </div>
        </section>

        <section className="hx-wrap hx-section hx-guides hx-guides-four" aria-labelledby="hx-guides">
          <h2 id="hx-guides">Do it yourself</h2>
          <ul>
            {guides.map(({ key, post }) => (
              <li key={post.slug}><Go to={`/blog/${post.slug}`} onNavigate={onNavigate}><small>{SERVICES[key].name}</small><h3>{post.title}</h3><p>{post.description}</p></Go></li>
            ))}
          </ul>
          <Go to="/blog" onNavigate={onNavigate} className="hx-more">All guides <ArrowRight size={18} aria-hidden="true" /></Go>
        </section>

        <Closing title="What do you need help with?" onNavigate={onNavigate} />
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
      <Go to={`/scan?address=${USDC}`} onNavigate={onNavigate}>No address? Try it with USDC</Go>
    </form>
  );
}
