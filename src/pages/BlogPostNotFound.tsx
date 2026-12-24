import { ArticleList } from '../components/blog/ArticleList';
import { PageShell } from '../components/shells';
import { Container } from '../components/ui';
import { getAllPosts } from '../lib/blog';

export default function BlogPostNotFound({ onNavigate }: { onNavigate: (target: string) => void }) {
  return (
    <PageShell>
      <Container>
        <h1 className="text-4xl font-bold">We could not find that article</h1>
        <p className="mt-4 text-lg">The address may be wrong, or the article may have moved. These are the newest ones.</p>
        <ArticleList posts={getAllPosts().slice(0, 3)} onNavigate={onNavigate} />
      </Container>
    </PageShell>
  );
}
