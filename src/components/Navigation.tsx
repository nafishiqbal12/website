import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../lib/auth/useAuth';
import { Go, type Navigate } from '../modules/site/Go';
import { Logo } from '../modules/site/Logo';

const LINKS = [
  { label: 'Scanner', path: '/scan', pages: ['scan'] },
  { label: 'Services', path: '/build', pages: ['build', 'automate', 'operate', 'grow'] },
  { label: 'Pricing', path: '/pricing', pages: ['pricing'] },
  { label: 'Guides', path: '/blog', pages: ['blog'] },
  { label: 'Docs', path: '/docs', pages: ['docs'] },
];

export default function Navigation({ currentPage, onNavigate }: { currentPage: string; onNavigate: Navigate }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const go: Navigate = (target) => {
    setOpen(false);
    onNavigate(target);
  };

  return (
    <header className="hx-header">
      <div className="hx-wrap">
        <Go to="/" onNavigate={go}><Logo /></Go>
        <button type="button" className="hx-menu" aria-expanded={open} aria-controls="hx-nav" onClick={() => setOpen(!open)}>
          {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          <span className="sr-only">Menu</span>
        </button>
        <nav id="hx-nav" aria-label="Main" data-open={open}>
          {LINKS.map(({ label, path, pages }) => <Go key={path} to={path} onNavigate={go} current={pages.includes(currentPage)}>{label}</Go>)}
          <Go to={user ? '/dashboard' : '/login'} onNavigate={go} className="hx-login">{user ? 'Dashboard' : 'Log in'}</Go>
        </nav>
      </div>
    </header>
  );
}
