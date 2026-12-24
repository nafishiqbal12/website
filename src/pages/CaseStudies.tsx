import { PageShell } from '../components/shells';
import { Button, Container } from '../components/ui';

export default function CaseStudies({ onNavigate }: { onNavigate: (target: string) => void }) {
  return (
    <PageShell>
      <Container narrow>
        <h1 className="text-4xl font-bold sm:text-5xl">We have no public case studies yet</h1>
        <p className="mt-5 text-lg leading-8">We publish one only when a client agrees and the numbers can be checked. Until then, you can read our own code and guides.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => window.open('https://github.com/nafishiqbal12/blockwavelab-aws-devops', '_blank', 'noopener')}>Read our release setup on GitHub</Button>
          <Button variant="outline" onClick={() => onNavigate('/blog')}>Open the guides</Button>
        </div>
      </Container>
    </PageShell>
  );
}
