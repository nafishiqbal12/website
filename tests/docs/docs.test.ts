import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../src/config/site.js';
import { DOC_ALIASES, DOC_PAGES, PILLARS, resolveDoc, searchDocs } from '../../src/modules/docs/content';
import { getRouteFromPath } from '../../src/routes/routeConfig';

const text = JSON.stringify(DOC_PAGES);

describe('documentation', () => {
  it('has unique addresses, and every page has text', () => {
    expect(new Set(DOC_PAGES.map((page) => page.path)).size).toBe(DOC_PAGES.length);
    for (const page of DOC_PAGES) expect(page.blocks.length, page.path).toBeGreaterThan(0);
  });

  it('links only to pages that exist', () => {
    const targets = DOC_PAGES.flatMap((page) => page.blocks.flatMap((block) => (block.type === 'links' ? block.paths : block.type === 'action' ? [block.target] : [])));
    for (const target of [...targets, ...Object.values(DOC_ALIASES)]) {
      if (target.startsWith('/docs')) expect(resolveDoc(target).kind, target).not.toBe('missing');
      else expect(getRouteFromPath(target).path, target).toBe(target);
    }
  });

  it('keeps every address that the footer and older pages use', () => {
    const sources = ['src/components/Footer.tsx', 'src/pages/PricingPage.tsx', 'src/modules/home/HomePage.tsx', 'src/components/Navigation.tsx', 'src/modules/services/ServicePage.tsx', 'src/pages/InquiryPage.tsx', 'src/pages/Blog.tsx'].map((file) => fs.readFileSync(file, 'utf8')).join('\n');
    const used = new Set(sources.match(/(?<!\.)\/docs(?:\/[a-z-]+)*/g));
    expect(used.size).toBeGreaterThan(3);
    for (const path of [...used, '/docs/platform', '/docs/how-it-works']) expect(resolveDoc(path).kind, path).not.toBe('missing');
    expect(resolveDoc('/docs/nope').kind).toBe('missing');
  });

  it('does not show internal status notes to clients', () => {
    expect(text).not.toMatch(/NOT VERIFIED|UNRESOLVED|DRAFT|PENDING OWNER|internal evidence|runtime evidence/i);
  });

  it('is complete in the sitemap', () => {
    const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
    for (const path of ['/docs', '/docs/services', ...PILLARS.map((pillar) => pillar.path), ...DOC_PAGES.map((page) => page.path)]) {
      expect(sitemap).toContain(`<loc>${SITE_URL}${path}</loc>`);
    }
    expect(fs.readFileSync('public/robots.txt', 'utf8')).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it('finds text inside pages and ranks titles first', () => {
    expect(searchDocs('seed phrase').map((page) => page.path)).toContain('/docs/scanner');
    expect(searchDocs('scanner')[0].path).toBe('/docs/scanner');
    expect(searchDocs('zzzz')).toEqual([]);
    expect(searchDocs('  ')).toEqual([]);
  });
});
