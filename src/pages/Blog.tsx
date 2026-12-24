import { useState } from 'react';
import { Search } from 'lucide-react';
import { ArticleList } from '../components/blog/ArticleList';
import { PageShell } from '../components/shells';
import { Button, Container } from '../components/ui';
import { getAllPosts, getPostsByTag, PILLAR_TAGS, searchPosts } from '../lib/blog';

const FILTERS = ['All', ...PILLAR_TAGS] as const;

export default function Blog({ onNavigate }: { onNavigate: (target: string) => void }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [query, setQuery] = useState('');
  const posts = searchPosts(filter === 'All' ? getAllPosts() : getPostsByTag(filter), query);

  return (
    <PageShell>
      <Container>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">Practical guides for Web3 teams</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
          Release safely, protect your users, automate routine work and support your community.
        </p>

        <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by service area">
            {FILTERS.map((item) => (
              <Button key={item} size="sm" variant={filter === item ? 'primary' : 'secondary'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</Button>
            ))}
          </div>
          <label className="flex w-full items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 focus-within:ring-2 focus-within:ring-cyan-300 lg:max-w-xs">
            <Search size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
            <span className="sr-only">Search articles</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles" className="w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-400" />
          </label>
        </div>

        <p className="sr-only" role="status">{posts.length} {posts.length === 1 ? 'article' : 'articles'}</p>
        {posts.length > 0 ? (
          <ArticleList posts={posts} onNavigate={onNavigate} />
        ) : (
          <div className="mt-10 border-t border-slate-800 pt-8">
            <p className="text-lg text-slate-100">No article matches your search.</p>
            <Button className="mt-4" variant="outline" onClick={() => { setQuery(''); setFilter('All'); }}>Show all articles</Button>
          </div>
        )}
      </Container>
    </PageShell>
  );
}
