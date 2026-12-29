import { StrictMode } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import { AuthProvider } from './lib/auth/AuthProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ACCOUNTS_OPEN } from './config/site.js';

/** The same tree in the browser and in the build, so React can take over the ready HTML. */
export default function Root({ path, search }: { path: string; search?: string }) {
  const app = <App path={path} search={search} />;
  return (
    <StrictMode>
      <ErrorBoundary>
        <HelmetProvider context={{}}>{ACCOUNTS_OPEN ? <AuthProvider>{app}</AuthProvider> : app}</HelmetProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
