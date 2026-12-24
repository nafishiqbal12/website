import { PageShell } from '../components/shells';
import { Button, Container } from '../components/ui';

export default function NotFound({ onNavigate }: { onNavigate: (target: string) => void }) {
  return (
    <PageShell>
      <Container narrow>
        <h1 className="text-4xl font-bold tracking-tight text-slate-50">We could not find that page</h1>
        <p className="mt-4 text-lg leading-8 text-slate-300">The address may be wrong, or the page may have moved.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => onNavigate('/')}>Go to the home page</Button>
          <Button variant="outline" onClick={() => onNavigate('/docs')}>Open the docs</Button>
        </div>
      </Container>
    </PageShell>
  );
}
