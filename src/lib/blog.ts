import type { ComponentType, ReactNode } from 'react';

export const PILLAR_TAGS = ['BUILD', 'AUTOMATE', 'OPERATE', 'GROW'] as const;
export type PillarTag = (typeof PILLAR_TAGS)[number];

type ArticleProps = {
  components?: { a?: (props: { href?: string; children?: ReactNode }) => ReactNode };
};

/** Each article keeps its own details in the front matter of its .mdx file. */
type FrontMatter = {
  title: string;
  /** The title in search results, when the title on the page is not clear alone. */
  seoTitle?: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  /** The first tag is the service area. */
  tags: string[];
  author: string;
  /** Counted from the text at build time. */
  readingMinutes: number;
};

type PostModule = { default: ComponentType<ArticleProps>; frontmatter: FrontMatter };

export type Post = FrontMatter & { slug: string; Component: ComponentType<ArticleProps> };

const modules = import.meta.glob<PostModule>('../content/blog/*.mdx', { eager: true });

const POSTS: Post[] = Object.entries(modules)
  .map(([path, module]) => ({
    ...module.frontmatter,
    slug: path.split('/').pop()!.replace(/\.mdx$/, ''),
    Component: module.default,
  }))
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export function getAllPosts(): Post[] {
  return POSTS;
}

export function getPostBySlug(slug: string): Post | undefined {
  return POSTS.find((post) => post.slug === slug);
}

function sameTag(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function getPostsByTag(tag: string): Post[] {
  return POSTS.filter((post) => post.tags.some((item) => sameTag(item, tag)));
}

/** Articles that share the most tags come first. Newer articles win a tie. */
export function getRelatedPosts(post: Post, count = 3): Post[] {
  const shared = (other: Post) => other.tags.filter((tag) => post.tags.some((item) => sameTag(item, tag))).length;
  return POSTS.filter((other) => other.slug !== post.slug).sort((a, b) => shared(b) - shared(a)).slice(0, count);
}

export function searchPosts(posts: Post[], query: string): Post[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return posts.filter((post) => {
    const text = [post.title, post.description, ...post.tags].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function formatPostDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}
