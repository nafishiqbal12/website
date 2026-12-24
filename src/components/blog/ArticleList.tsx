import { formatPostDate, type Post } from '../../lib/blog';
import { Link } from '../ui';

type ArticleListProps = { posts: Post[]; onNavigate: (target: string) => void; heading?: 'h2' | 'h3' };

export function ArticleList({ posts, onNavigate, heading: Heading = 'h2' }: ArticleListProps) {
  return (
    <ul className="mt-8 divide-y divide-slate-800 border-y border-slate-800">
      {posts.map((post) => (
        <li key={post.slug} className="grid gap-2 py-7 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8">
          <PostMeta post={post} />
          <div className="max-w-2xl">
            <Heading className="text-xl font-semibold leading-snug sm:text-2xl">
              <Link href={`/blog/${post.slug}`} targetPath={`/blog/${post.slug}`} onNavigate={onNavigate} className="text-slate-50 hover:text-cyan-200">{post.title}</Link>
            </Heading>
            <p className="mt-2 leading-7 text-slate-300">{post.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PostMeta({ post }: { post: Post }) {
  return (
    <p className="flex flex-wrap gap-x-3 text-sm leading-7 text-slate-400 md:block">
      <time dateTime={post.publishedAt} className="block">{formatPostDate(post.publishedAt)}</time>
      <span className="block">{post.readingMinutes} min read</span>
      <span className="block text-cyan-200">{post.tags[0]}</span>
    </p>
  );
}
