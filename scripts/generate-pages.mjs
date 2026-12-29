// Runs after "vite build". Search engines and social networks may not run JavaScript, so each public page gets its own
// HTML file with its title, its full text, its links and its share image. Unknown addresses get 404.html, with a real 404 status.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const dist = path.join(process.cwd(), 'dist');
const serverDist = path.join(process.cwd(), 'dist-ssr');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ROOT = '<div id="root"></div>';
if (!template.includes(ROOT)) throw new Error('index.html has no empty root element.');

function setMeta(html, name, value) {
  const pattern = new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*`);
  if (!pattern.test(html)) throw new Error(`index.html has no ${name} tag.`);
  return html.replace(pattern, (_, start) => start + escapeHtml(value));
}

function render({ seo, pageUrl, ogImage }, schema, body) {
  // A page that search engines must not list has no canonical address.
  const canonical = seo.noIndex ? '' : `\n    <link rel="canonical" href="${escapeHtml(pageUrl)}" />`;
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(seo.title)}</title>${canonical}`);
  const values = {
    description: seo.description, robots: seo.noIndex ? 'noindex, follow' : 'index, follow',
    'og:title': seo.title, 'og:description': seo.description, 'og:type': seo.ogType === 'article' ? 'article' : 'website', 'og:url': pageUrl, 'og:image': ogImage,
    'twitter:title': seo.title, 'twitter:description': seo.description, 'twitter:image': ogImage,
  };
  for (const [name, value] of Object.entries(values)) html = setMeta(html, name, value);
  html = html.replace('</head>', () => `  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>\n  </head>`);
  return html.replace(ROOT, () => body);
}

await build({ logLevel: 'error', build: { ssr: 'src/entry-server.tsx', outDir: serverDist, emptyOutDir: true, copyPublicDir: false }, ssr: { noExternal: ['react-helmet-async'] } });
try {
  const { DOC_ALIASES, getAllPosts, getPageSchema, getPostBySlug, getRouteFromPath, getSeoForRoute, renderPage } = await import(pathToFileURL(path.join(serverDist, 'entry-server.js')).href);

  const sitemap = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  const tags = [...new Set(getAllPosts().flatMap((post) => post.tags))].map((tag) => `/blog/tag/${tag}`);
  const pages = new Set([...sitemap, ...tags, ...Object.keys(DOC_ALIASES), '/case-studies', '/404']);

  for (const page of pages) {
    const route = getRouteFromPath(page);
    const post = route.page === 'blog-post' ? getPostBySlug(route.slug) : undefined;
    const result = getSeoForRoute(route, post);
    if (route.page === 'not-found' && page !== '/404') throw new Error(`${page} is listed, but it does not exist.`);
    if (sitemap.includes(page) && result.seo.noIndex) throw new Error(`${page} is in the sitemap, but search engines must not list it.`);
    const image = path.join(dist, new URL(result.ogImage).pathname);
    if (!fs.existsSync(image)) throw new Error(`${page} has no share image at ${image}.`);
    const content = await renderPage(page);
    if (!content.includes('<h1')) throw new Error(`${page} has no main heading in its HTML.`);
    const file = path.join(dist, page === '/' ? 'index.html' : `${page.slice(1)}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(result, getPageSchema(route, result, post), `<div id="root" data-path="${escapeHtml(route.path)}">${content}</div>`));
  }

  // The client area uses one empty page. _redirects sends its addresses here.
  const login = getRouteFromPath('/login');
  const loginSeo = getSeoForRoute(login);
  fs.writeFileSync(path.join(dist, 'app.html'), render(loginSeo, getPageSchema(login, loginSeo), ROOT));
  console.log(`Created ${pages.size} pages and app.html.`);
} finally {
  fs.rmSync(serverDist, { recursive: true, force: true });
}
