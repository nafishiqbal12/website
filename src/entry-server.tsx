import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import Root from './Root';

export { getSeoForRoute } from './routes/seoConfig';
export { getRouteFromPath } from './routes/routeConfig';
export { getAllPosts, getPostBySlug } from './lib/blog';
export { DOC_ALIASES } from './modules/docs/content';
export { getPageSchema } from './lib/seo/pageSchema';

/** The full HTML of one page. It waits for every part that loads later. */
export function renderPage(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = '';
    const output = new Writable({
      write(chunk, _encoding, done) {
        html += chunk.toString();
        done();
      },
      final(done) {
        resolve(html);
        done();
      },
    });
    const stream = renderToPipeableStream(<Root path={path} />, {
      onAllReady: () => stream.pipe(output),
      onError: reject,
    });
  });
}
