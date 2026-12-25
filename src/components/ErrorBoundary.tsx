import { Component, type ReactNode } from 'react';
import { CONTACT_EMAIL } from '../config/site.js';
import { sendForm } from '../lib/forms';

/** Returns true only the first time in this browser tab. Storage can be blocked, so it fails safe. */
function firstTime(key: string) {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}

/** After a new release, an open tab can ask for a file that no longer exists. One reload fixes it. */
export function reloadOnMissingFile() {
  window.addEventListener('vite:preloadError', (event) => {
    if (!firstTime('bw-reloaded')) return;
    event.preventDefault();
    window.location.reload();
  });
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (!import.meta.env.PROD || !firstTime('bw-error-sent')) return;
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    // The address is sent without its query, because that can hold a contract address or a login code.
    sendForm('site-error', { message: message.slice(0, 500), page: window.location.pathname, browser: navigator.userAgent.slice(0, 200) }).catch(() => undefined);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto w-[calc(100%-2.5rem)] max-w-2xl py-24" role="alert">
        <h1 className="text-4xl font-bold">Something broke on our side</h1>
        <p className="mt-4 text-lg leading-8">Reload the page and try again.{CONTACT_EMAIL ? <> If it still fails, write to <a className="font-semibold underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : ' If it still fails, come back in a few minutes.'}</p>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <button type="button" className="hx-button" onClick={() => window.location.reload()}>Reload the page</button>
          <a className="font-semibold underline underline-offset-4" href="/">Go to the home page</a>
        </div>
      </main>
    );
  }
}
