import { ArrowLeft } from 'lucide-react';
import { ArticleList } from '../components/blog/ArticleList';
import { PageShell } from '../components/shells';
import { Container, Link } from '../components/ui';
import { getAllPosts, getPostsByTag } from '../lib/blog';

export default function BlogTag({ tag, onNavigate }: { tag: string; onNavigate: (target: string) => void }) {
  const posts = getPostsByTag(tag);
  return (
    <PageShell>
      <Container>
        <Link href="/blog" targetPath="/blog" onNavigate={onNavigate} className="inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} aria-hidden="true" />All articles</Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-50 [overflow-wrap:anywhere]">{posts.length > 0 ? `Articles about ${tag}` : 'No articles on this topic'}</h1>
        {posts.length === 0 ? <p className="mt-4 text-lg text-slate-300">These articles may help instead.</p> : null}
        <ArticleList posts={posts.length > 0 ? posts : getAllPosts().slice(0, 3)} onNavigate={onNavigate} />
      </Container>
    </PageShell>
  );
}
