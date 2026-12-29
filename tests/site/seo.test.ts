import fs from 'node:fs';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import type { Post } from '../../src/lib/blog';
import { getPageSchema } from '../../src/lib/seo/pageSchema';
import { getRouteFromPath } from '../../src/routes/routeConfig';
import { getSeoForRoute } from '../../src/routes/seoConfig';

const read = (slug: string) => ({ slug, ...matter(fs.readFileSync(`src/content/blog/${slug}.mdx`, 'utf8')).data }) as Post;
const paths = [...fs.readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const pages = paths.map((path) => {
  const route = getRouteFromPath(path);
  const post = route.page === 'blog-post' ? read(route.slug!) : undefined;
  return { path, route, post, result: getSeoForRoute(route, post) };
});

describe('search engine details', () => {
  it('gives each listed page its own title and description', () => {
    expect(new Set(pages.map(({ result }) => result.seo.title)).size).toBe(pages.length);
    expect(new Set(pages.map(({ result }) => result.seo.description)).size).toBe(pages.length);
    for (const { path, result } of pages) {
      expect(result.seo.title.length, path).toBeLessThanOrEqual(75);
      expect(result.seo.description.length, path).toBeLessThanOrEqual(160);
      expect(result.seo.noIndex, path).toBeFalsy();
    }
  });

  it('keeps short lists and closed pages out of search results', () => {
    for (const path of ['/blog/tag/Security', '/case-studies', '/login', '/nope']) expect(getSeoForRoute(getRouteFromPath(path)).seo.noIndex, path).toBe(true);
  });

  it('never calls the scan or the service a security audit in search results', () => {
    for (const { path, result } of pages) expect(`${result.seo.title} ${result.seo.description}`, path).not.toMatch(/audit/i);
  });

  it('describes each page once in structured data', () => {
    for (const { path, route, post, result } of pages) {
      const graph = getPageSchema(route, result, post)['@graph'] as { '@type': string }[];
      const types = graph.map((node) => node['@type']);
      expect(new Set(types).size, path).toBe(types.length);
      expect(types, path).toContain(post ? 'BlogPosting' : 'WebPage');
    }
    expect(JSON.stringify(pages.map(({ route, post, result }) => getPageSchema(route, result, post)))).not.toMatch(/Review|Rating/);
  });

  it('dates only the pages with a known date', () => {
    const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
    for (const { path, post } of pages) {
      const entry = sitemap.split('<url>').find((part) => part.includes(`${path}</loc>`))!;
      if (post) expect(entry, path).toContain(`<lastmod>${post.updatedAt ?? post.publishedAt}</lastmod>`);
      else if (path !== '/blog') expect(entry, path).not.toContain('lastmod');
    }
  });
});
