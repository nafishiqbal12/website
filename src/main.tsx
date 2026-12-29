import { createRoot, hydrateRoot } from 'react-dom/client';
import Root from './Root';
import '@fontsource-variable/archivo/wdth.css';
import './index.css';
import './modules/site/site.css';
import { reloadOnMissingFile } from './components/ErrorBoundary';
import { getRouteFromPath } from './routes/routeConfig';

reloadOnMissingFile();

const container = document.getElementById('root')!;
const route = getRouteFromPath(window.location.pathname);
const ready = container.dataset.path;

// The build puts the finished text of each page in the HTML file. React takes it over only if it is the text of this address.
if (ready !== undefined && (ready === route.path || (ready === '/404' && route.page === 'not-found'))) {
  hydrateRoot(container, <Root path={window.location.pathname} />);
} else {
  container.textContent = '';
  createRoot(container).render(<Root path={window.location.pathname} search={window.location.search.slice(1)} />);
}
