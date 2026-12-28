import { useState, type FormEvent } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { normalizeAddress } from '../watch/scanner';
import { getAllPosts } from '../../lib/blog';
import { CONTROL_CHECK, priceText } from '../offers/offers';
import { Closing } from '../site/Closing';
import { Go, type Navigate } from '../site/Go';
import photo from '../site/nafish-iqbal.jpg';
import { RealScan, USDC } from './RealScan';

const SERVICES = [
  { verb: 'Build', path: '/build', text: 'We set up your cloud, access and release pipeline.', price: 'From $600' },
  { verb: 'Operate', path: '/operate', text: 'We coordinate releases and incidents with your team.', price: 'From $99 a month' },
  { verb: 'Automate', path: '/automate', text: 'We take one repeated task and automate it, with limits.', price: 'From $350' },
  { verb: 'Grow', path: '/grow', text: 'An optional extra: guides, updates and community answers.', price: 'From $99 a month' },
];

const TOOLS = ['Base', 'AWS', 'Terraform', 'GitHub Actions', 'Docker'];

const RELEASE_STEPS = [
  { name: 'Push to main', note: 'Only this branch can deploy' },
  { name: 'GitHub Actions', note: 'Short-lived access, no stored AWS keys' },
  { name: 'Container image', note: 'Named after the exact commit' },
  { name: 'Server', note: 'No SSH port is open' },
  { name: 'Health check', note: 'Must pass before we keep it' },
];

export default function HomePage({ onNavigate }: { onNavigate: Navigate }) {
  const guides = getAllPosts().slice(0, 3);
  return (
    <div className="hx">
        <div className="hx-top">
          <section className="hx-hero hx-wrap">
            <div>
              <p className="hx-eyebrow">Free contract scanner + DevOps for Web3 teams</p>
              <h1>Know who can take over your smart contract</h1>
              <p className="hx-lead">Paste a contract address on Base. We show who owns it and whether its code can change. Then we help you fix it.</p>
              <ScanForm onNavigate={onNavigate} />
            </div>
            <RealScan onNavigate={onNavigate} />
          </section>
        </div>

        <section className="hx-tools" aria-labelledby="hx-tools">
          <div className="hx-wrap">
            <h2 id="hx-tools">Tools we work with</h2>
            <ul>{TOOLS.map((tool) => <li key={tool}>{tool}</li>)}</ul>
          </div>
        </section>

        <section className="hx-wrap hx-section hx-check" aria-labelledby="hx-check">
          <div>
            <h2 id="hx-check">Start with one small check</h2>
            <p className="hx-lead">{CONTROL_CHECK.result}</p>
            <div className="hx-actions">
              <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Order a check</button>
              <Go to="/sample-report" onNavigate={onNavigate}>Read a real sample report</Go>
            </div>
          </div>
          <dl>
            <div><dt>Price</dt><dd>{priceText(CONTROL_CHECK)}</dd></div>
            <div><dt>Ready in</dt><dd>{CONTROL_CHECK.time}</dd></div>
            <div><dt>We need</dt><dd>Only the contract address. No keys and no access.</dd></div>
          </dl>
        </section>

        <section className="hx-wrap hx-section" aria-labelledby="hx-services">
          <div className="hx-intro">
            <h2 id="hx-services">Then we help you fix it</h2>
            <p>Our main work is DevOps: cloud, releases and operations. You see the price before we start, and a monthly plan has a 7-day money-back guarantee.</p>
          </div>
          <ul className="hx-services">
            {SERVICES.map((service) => (
              <li key={service.verb}>
                <Go to={service.path} onNavigate={onNavigate}>
                  <h3>{service.verb}</h3>
                  <p>{service.text}</p>
                  <p className="hx-result">{service.price}</p>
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
            <p>I am Nafish Iqbal, a DevOps and cloud engineer in Dhaka. I lead the technical work at BlockWaveLab. I came to DevOps from telecom and networking, so I look for a problem from the network up.</p>
            <p>BlockWaveLab started as a Web3 marketing agency. Today the team does mostly DevOps, and we still help with content and community when a client asks.</p>
            <p>Your first job with us is small and has a fixed price. You can check everything we deliver before you commit to more.</p>
            <div className="hx-actions">
              <a href="https://www.linkedin.com/in/nafishiqbal12" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a href="https://github.com/nafishiqbal12" target="_blank" rel="noopener noreferrer">GitHub</a>
            </div>
          </div>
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

        <Closing title="What are you about to release?" onNavigate={onNavigate} />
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
