import { PageShell } from '../components/shells';
import { Button, Container } from '../components/ui';

export default function AccountsClosed({ onNavigate }: { onNavigate: (target: string) => void }) {
  return (
    <PageShell>
      <Container narrow>
        <h1 className="text-4xl font-bold sm:text-5xl">Client accounts are not open yet</h1>
        <p className="mt-5 text-lg leading-8">You do not need one to work with us. Send a request, and we handle the proposal and the invoice by email.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => onNavigate('/contact')}>Send a request</Button>
          <Button variant="outline" onClick={() => onNavigate('/pricing')}>See the prices</Button>
        </div>
      </Container>
    </PageShell>
  );
}
