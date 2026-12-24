import fs from 'node:fs';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { readingMinutes } from '../../scripts/remark-reading-time.mjs';
import { resolveDoc } from '../../src/modules/docs/content';
import { getRouteFromPath, resolveNavigationTarget } from '../../src/routes/routeConfig';

const files = fs.readdirSync('src/content/blog').filter((file) => file.endsWith('.mdx'));
const posts = files.map((file) => ({ slug: file.replace(/\.mdx$/, ''), ...matter(fs.readFileSync(`src/content/blog/${file}`, 'utf8')) }));

describe('blog articles', () => {
  it.each(posts)('$slug has complete details and enough text', ({ data, content }) => {
    expect(data.title.length).toBeGreaterThan(10);
    expect(data.description.length).toBeLessThanOrEqual(160);
    expect(data.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(['BUILD', 'AUTOMATE', 'OPERATE', 'GROW']).toContain(data.tags[0]);
    expect(content.split(/\s+/).length).toBeGreaterThan(350);
    expect(content).not.toMatch(/^# /m);
  });

  it('links only to pages that exist', () => {
    const slugs = new Set(posts.map((post) => post.slug));
    for (const { slug, content } of posts) {
      for (const [, target] of content.matchAll(/\]\((\/[^)]*)\)/g)) {
        const label = `${slug} -> ${target}`;
        if (target.startsWith('/blog/')) expect(slugs.has(target.slice(6)), label).toBe(true);
        else if (target.startsWith('/docs')) expect(resolveDoc(target).kind, label).not.toBe('missing');
        else expect(getRouteFromPath(target).path, label).toBe(target);
      }
    }
  });

  it('lists each article in the sitemap', () => {
    const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
    for (const { slug } of posts) expect(sitemap).toContain(`/blog/${slug}</loc>`);
  });
});

describe('blog helpers', () => {
  it('counts reading time from the words', () => {
    expect(readingMinutes('word '.repeat(600))).toBe(3);
    expect(readingMinutes('- one -- two')).toBe(1);
  });
  it('opens the right page from each item in the main menu', () => {
    const menu = fs.readFileSync('src/components/Navigation.tsx', 'utf8').matchAll(/\{ name: '[^']+', path: '([^']+)' \}/g);
    const items = [...menu].map(([, item]) => item);
    expect(items).toContain('blog');
    for (const item of items) expect(getRouteFromPath(resolveNavigationTarget(item)).page, item).toBe(item);
  });
  it('reads topics with spaces from the address', () => {
    expect(getRouteFromPath('/blog/tag/AI%20agents')).toMatchObject({ slug: 'AI agents', path: '/blog/tag/AI%20agents' });
    expect(getRouteFromPath('/blog/tag/%E0%A4%A')).toMatchObject({ page: 'blog-tag' });
  });
});
