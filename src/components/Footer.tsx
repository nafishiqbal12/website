import { CONTACT_EMAIL } from '../config/site.js';
import { Go, type Navigate } from '../modules/site/Go';
import { Logo } from '../modules/site/Logo';

const LINKS = [
  ['Scanner', '/scan'],
  ['Sample report', '/sample-report'],
  ['Build', '/build'],
  ['Automate', '/automate'],
  ['Operate', '/operate'],
  ['Grow', '/grow'],
  ['Pricing', '/pricing'],
  ['How we work', '/docs/lifecycle'],
  ['Guides', '/blog'],
  ['Docs', '/docs'],
  ['Security', '/docs/security'],
  ['Privacy', '/docs/privacy'],
  ['Terms', '/docs/terms'],
  ['Contact', '/contact'],
];

export default function Footer({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <footer className="hx-footer">
      <div className="hx-wrap">
        <Logo />
        <nav aria-label="Footer">
          {LINKS.map(([label, path]) => <Go key={path} to={path} onNavigate={onNavigate}>{label}</Go>)}
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : null}
          <a href="https://www.linkedin.com/company/controlkept/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://x.com/controlkept" target="_blank" rel="noopener noreferrer">X</a>
          <a href="https://t.me/Alex_TNH" target="_blank" rel="noopener noreferrer">Telegram</a>
        </nav>
        <p suppressHydrationWarning>{`© ${new Date().getFullYear()} ControlKept`}</p>
      </div>
    </footer>
  );
}
