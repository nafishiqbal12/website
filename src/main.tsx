import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import '@fontsource-variable/archivo/wdth.css';
import './index.css';
import './modules/site/site.css';
import { AuthProvider } from './lib/auth/AuthProvider';
import { ErrorBoundary, reloadOnMissingFile } from './components/ErrorBoundary';
import { ACCOUNTS_OPEN } from './config/site.js';

reloadOnMissingFile();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        {ACCOUNTS_OPEN ? <AuthProvider><App /></AuthProvider> : <App />}
      </HelmetProvider>
    </ErrorBoundary>
  </StrictMode>
);
