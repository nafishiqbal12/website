import { ACCOUNTS_OPEN, SITE_URL } from '../src/config/site.js';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const siteUrl = SITE_URL;
const workspaceRoot = process.cwd();

const requiredPaths = [
  '/',
  '/build',
  '/automate',
  '/operate',
  '/grow',
  '/scan',
  '/pricing',
  '/contact',
  '/docs',
  '/docs/services',
  '/docs/services/build',
  '/docs/services/automate',
  '/docs/services/operate',
  '/docs/services/grow',
  '/docs/getting-started',
  '/docs/lifecycle',
  '/docs/client-guide',
  '/docs/scanner',
  '/docs/services/build/delivery-infrastructure-foundation',
  '/docs/services/build/cicd-hardening-release-workflow',
  '/docs/services/automate/automation-workflow-foundation',
  '/docs/services/operate/managed-release-operations',
  '/docs/services/grow/technical-readiness-trust-systems',
  ...(ACCOUNTS_OPEN ? ['/docs/account', '/docs/projects'] : []),
  '/docs/payments',
  '/docs/security',
  '/docs/faq',
  '/docs/troubleshooting',
  '/sample-report',
  '/docs/privacy',
  '/docs/terms',
  '/blog',
];

// Every article in the content folder is listed without a manual step.
const articleDates = new Map();
for (const file of fs.readdirSync(path.join(workspaceRoot, 'src', 'content', 'blog')).sort()) {
  if (!file.endsWith('.mdx')) continue;
  const { data } = matter(fs.readFileSync(path.join(workspaceRoot, 'src', 'content', 'blog', file), 'utf8'));
  const articlePath = `/blog/${file.replace(/\.mdx$/, '')}`;
  requiredPaths.push(articlePath);
  articleDates.set(articlePath, data.updatedAt ?? data.publishedAt);
}
articleDates.set('/blog', [...articleDates.values()].sort().at(-1));

// Search engines ignore a date that changes with every build. Only a page with a known date gets one.
function buildSitemapXml(paths) {
  const urls = paths.map((page) => {
    const date = articleDates.get(page);
    return `  <url>\n    <loc>${siteUrl}${page}</loc>${date ? `\n    <lastmod>${date}</lastmod>` : ''}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
}

function writeFile(targetPath, content) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
}

function main() {
  const all = [...new Set(requiredPaths)].sort();
  const sitemapXml = buildSitemapXml(all);
  const publicSitemapPath = path.join(workspaceRoot, 'public', 'sitemap.xml');
  writeFile(publicSitemapPath, sitemapXml);
  writeFile(path.join(workspaceRoot, 'public', 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

  console.log(`Sitemap generated with ${all.length} URLs.`);
}

main();
