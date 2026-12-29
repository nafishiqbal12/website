import { useMemo, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ArticleList } from '../components/blog/ArticleList';
import { PageShell } from '../components/shells';
import { Button, Container, Link } from '../components/ui';
import { SERVICE_KEYS, SERVICES } from '../modules/services/services';
import { formatPostDate, getRelatedPosts, type Post } from '../lib/blog';

type BlogPostPageProps = { post: Post; onNavigate: (target: string) => void };

export default function BlogPostPage({ post, onNavigate }: BlogPostPageProps) {
  const components = useMemo(() => ({
    a: ({ href = '', children }: { href?: string; children?: ReactNode }) =>
      href.startsWith('/')
        ? <Link href={href} targetPath={href} onNavigate={onNavigate}>{children}</Link>
        : <Link href={href} target="_blank" rel="noopener noreferrer">{children}</Link>,
  }), [onNavigate]);
  const service = SERVICE_KEYS.find((key) => key.toUpperCase() === post.tags[0]);
  const wasUpdated = post.updatedAt && post.updatedAt !== post.publishedAt;

  return (
    <PageShell>
      <Container narrow>
        <article className="mx-auto max-w-2xl">
          <Link href="/blog" targetPath="/blog" onNavigate={onNavigate} className="inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} aria-hidden="true" />All articles</Link>
          <header className="mt-8 border-b border-line pb-8">
            <h1 className="text-balance text-3xl font-bold leading-tight sm:text-5xl">{post.title}</h1>
            <p className="mt-5 text-lg leading-8">{post.description}</p>
            <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-6 text-soft">
              <span>{post.author}</span>
              <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
              {wasUpdated ? <span>Updated <time dateTime={post.updatedAt}>{formatPostDate(post.updatedAt!)}</time></span> : null}
              <span>{post.readingMinutes} min read</span>
            </p>
          </header>
          <div className="bw-article py-10"><post.Component components={components} /></div>
          <ul className="flex flex-wrap gap-2 border-t border-line pt-6" aria-label="Topics">
            {post.tags.map((tag) => {
              const path = `/blog/tag/${encodeURIComponent(tag)}`;
              return <li key={tag}><Link href={path} targetPath={path} onNavigate={onNavigate} className="inline-block rounded-full border border-line px-3 py-1 text-sm">{tag}</Link></li>;
            })}
          </ul>
        </article>

        <aside className="mx-auto mt-12 max-w-2xl rounded-lg bg-calm p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Need help with this in your project?</h2>
          <p className="mt-2 leading-7">Tell us what you are building. We will reply with questions or a proposal.{service ? <> You can also read <Link href={`/${service}`} targetPath={`/${service}`} onNavigate={onNavigate} className="underline">what our {SERVICES[service].name} service includes</Link>.</> : null}</p>
          <Button className="mt-5" onClick={() => onNavigate('/contact')}>Discuss your project</Button>
        </aside>

        <section className="mt-16" aria-labelledby="related-title">
          <h2 id="related-title" className="text-2xl font-bold">Read next</h2>
          <ArticleList posts={getRelatedPosts(post)} onNavigate={onNavigate} heading="h3" />
        </section>
      </Container>
    </PageShell>
  );
}
