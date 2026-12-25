// Runs after "vite build". Social networks do not run JavaScript, so each public page gets its own HTML file
// with its own title, text and share image. Unknown addresses get 404.html, with a real 404 status.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const dist = path.join(process.cwd(), 'dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function setMeta(html, name, value) {
  const pattern = new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*`);
  if (!pattern.test(html)) throw new Error(`index.html has no ${name} tag.`);
  return html.replace(pattern, (_, start) => start + escapeHtml(value));
}

function render({ seo, pageUrl, ogImage }) {
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(seo.title)}</title>\n    <link rel="canonical" href="${escapeHtml(pageUrl)}" />`);
  const values = {
    description: seo.description, robots: seo.noIndex ? 'noindex, nofollow' : 'index, follow',
    'og:title': seo.title, 'og:description': seo.description, 'og:type': seo.ogType === 'article' ? 'article' : 'website', 'og:url': pageUrl, 'og:image': ogImage,
    'twitter:title': seo.title, 'twitter:description': seo.description, 'twitter:image': ogImage,
  };
  for (const [name, value] of Object.entries(values)) html = setMeta(html, name, value);
  return html;
}

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const { getSeoForRoute } = await server.ssrLoadModule('/src/routes/seoConfig.ts');
  const { getRouteFromPath } = await server.ssrLoadModule('/src/routes/routeConfig.ts');
  const { getAllPosts, getPostBySlug } = await server.ssrLoadModule('/src/lib/blog.ts');
  const { DOC_ALIASES } = await server.ssrLoadModule('/src/modules/docs/content.ts');

  const sitemap = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  const tags = [...new Set(getAllPosts().flatMap((post) => post.tags))].map((tag) => `/blog/tag/${tag}`);
  const pages = new Set([...sitemap, ...tags, ...Object.keys(DOC_ALIASES), '/case-studies']);

  for (const page of pages) {
    const route = getRouteFromPath(page);
    const result = getSeoForRoute(route, route.page === 'blog-post' ? getPostBySlug(route.slug) : undefined);
    if (route.page === 'not-found' || result.seo.noIndex) throw new Error(`${page} is listed, but it does not exist.`);
    const image = path.join(dist, new URL(result.ogImage).pathname);
    if (!fs.existsSync(image)) throw new Error(`${page} has no share image at ${image}.`);
    const file = path.join(dist, page === '/' ? 'index.html' : `${page.slice(1)}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(result));
  }
  fs.writeFileSync(path.join(dist, '404.html'), render(getSeoForRoute(getRouteFromPath('/404'))));
  console.log(`Created ${pages.size} pages and 404.html.`);
} finally {
  await server.close();
}
