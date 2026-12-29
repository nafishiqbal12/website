import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { PageShell } from '../../components/shells';
import { Alert, Badge, Button, Card, Container, TextField } from '../../components/ui';
import {
  normalizeAddress,
  type Controller,
  type FindingSeverity,
  type ProxyKind,
  type ScanReport,
} from './scanner';
import { ControlDemo } from '../home/ControlDemo';
import { Go } from '../site/Go';
import { requestScan, type ScanOutcome } from './scanClient';

const CHECKS = [
  ['The owner', 'We read who owns the contract, and if that is one wallet, a multisig, another contract or nobody.'],
  ['The proxy', 'We look for five common proxy types. A proxy means that the code can probably be changed.'],
  ['The proxy admin', 'If the proxy stores an admin, we show what kind of account can upgrade the code.'],
  ['Roles and pause', 'We tell you if the contract uses roles, and if it reports that it is paused.'],
];

const GUIDES = [
  ['How to check who owns a smart contract', '/blog/who-controls-your-smart-contract'],
  ['How to check if a smart contract is upgradeable', '/blog/check-if-smart-contract-is-upgradeable'],
  ['How to transfer ownership to a multisig', '/blog/transfer-smart-contract-ownership-to-multisig'],
  ['A real report: who controls USDC on Base', '/sample-report'],
];

type ScanPageProps = { search: string; onNavigate: (target: string) => void };

const SEVERITY: Record<FindingSeverity, { label: string; tone: 'danger' | 'warning' | 'info' | 'success' }> = {
  high: { label: 'High', tone: 'danger' },
  medium: { label: 'Medium', tone: 'warning' },
  info: { label: 'Info', tone: 'info' },
  good: { label: 'Good', tone: 'success' },
};

const PROXY_LABEL: Record<ProxyKind, string> = {
  eip1967: 'EIP-1967 proxy',
  beacon: 'Beacon proxy',
  eip1822: 'EIP-1822 proxy',
  zeppelinos: 'Older OpenZeppelin proxy',
  minimal: 'Minimal proxy (clone)',
};

function describeController(controller: Controller | null) {
  if (!controller) return 'Not found';
  if (controller.kind === 'none') return 'None (zero address)';
  if (controller.kind === 'wallet') return 'Single wallet';
  if (controller.kind === 'multisig') return `${controller.threshold}-of-${controller.signers} multisig`;
  return 'Contract';
}

export default function ScanPage({ search, onNavigate }: ScanPageProps) {
  const [address, setAddress] = useState(() => new URLSearchParams(search).get('address') ?? '');
  const [inputError, setInputError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const latestScan = useRef(0);
  const openedFromLink = useRef(false);

  const runScan = useCallback(async (value: string) => {
    const normalized = normalizeAddress(value);
    if (!normalized) {
      setInputError('Enter a valid address: 0x followed by 40 characters.');
      return;
    }
    const scanId = ++latestScan.current;
    setInputError(undefined);
    setOutcome(null);
    setLoading(true);
    window.history.replaceState({}, '', `/scan?address=${normalized}`);

    const result = await requestScan(normalized).catch((): ScanOutcome => ({ ok: false, message: 'The scan did not finish. Try again soon.' }));
    if (scanId !== latestScan.current) return;
    setOutcome(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (openedFromLink.current) return;
    openedFromLink.current = true;
    if (address) void runScan(address);
  }, [address, runScan]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runScan(address);
  };

  return (
    <PageShell>
      <Container narrow>
        <section aria-labelledby="scan-title">
          <Badge tone="info">Free tool · Base network</Badge>
          <h1 id="scan-title" className="mt-4 text-4xl font-bold sm:text-5xl">
            See who controls a smart contract on Base
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8">
            Paste a contract address. We check who owns it, whether its code can change, and whether it is paused.
          </p>
        </section>

        <Card className="mt-8">
          <form onSubmit={submit} noValidate aria-label="Contract scan">
            <TextField
              label="Contract address"
              name="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="0x…"
              error={inputError}
              hint="We only read public data. Never enter a private key or seed phrase."
              aria-invalid={Boolean(inputError)}
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" disabled={loading} className="mt-5 w-full sm:w-auto">
              <Search size={16} aria-hidden="true" />
              {loading ? 'Scanning…' : 'Scan contract'}
            </Button>
          </form>
        </Card>

        <div aria-live="polite" className="mt-6">
          {outcome && !outcome.ok ? <Alert tone="danger" title="Scan not completed">{outcome.message}</Alert> : null}
          {outcome?.ok ? <ScanResult report={outcome.report} onNavigate={onNavigate} /> : null}
        </div>

        <section className="hx mt-16" aria-labelledby="scan-demo">
          <h2 id="scan-demo" className="mb-6">Why the owner matters</h2>
          <ControlDemo />
        </section>

        <section className="hx mt-16" aria-labelledby="scan-checks">
          <h2 id="scan-checks" className="mb-6">What the scanner checks</h2>
          <ul className="hx-next">{CHECKS.map(([title, text]) => <li key={title}><strong>{title}</strong>{text}</li>)}</ul>
          <p className="mt-6">It does not look for bugs, scams or prices, and it is not a security audit. <Go to="/docs/scanner" onNavigate={onNavigate} className="font-semibold underline underline-offset-4">What each result means</Go></p>
        </section>

        <section className="hx mt-16" aria-labelledby="scan-guides">
          <h2 id="scan-guides" className="mb-6">What to do with the result</h2>
          <ul className="hx-list">{GUIDES.map(([title, path]) => <li key={path}><Go to={path} onNavigate={onNavigate} className="underline underline-offset-4">{title}</Go></li>)}</ul>
        </section>
      </Container>
    </PageShell>
  );
}

function ScanResult({ report, onNavigate }: { report: ScanReport; onNavigate: (target: string) => void }) {
  const facts = report.isContract
    ? [
        ['Owner', describeController(report.owner), report.owner?.address],
        ['Upgradeable', report.proxy ? PROXY_LABEL[report.proxy.kind] : 'No standard proxy found', report.proxy?.implementation],
        ['Paused', report.paused === null ? 'Not reported' : report.paused ? 'Yes' : 'No', null],
      ]
    : [];

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">Scan result</h2>
          <p className="mt-1 break-all font-mono text-sm text-soft">{report.address}</p>
        </div>
        <a
          href={`https://basescan.org/address/${report.address}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bw-focus inline-flex items-center gap-1.5 rounded text-sm text-brand hover:underline"
        >
          View on BaseScan <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>

      {facts.length > 0 ? (
        <dl className="mt-6 grid gap-4 border-y border-line py-5 sm:grid-cols-3">
          {facts.map(([label, value, detail]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-soft">{label}</dt>
              <dd className="mt-1 font-medium">{value}</dd>
              {detail ? <dd className="mt-1 break-all font-mono text-sm text-soft">{detail}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}

      <ul className="divide-y divide-line">
        {report.findings.map((finding) => (
          <li key={finding.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:gap-4">
            <span className="w-20 shrink-0">
              <Badge tone={SEVERITY[finding.severity].tone}>
                {SEVERITY[finding.severity].label}
              </Badge>
            </span>
            <div className="min-w-0">
              <p className="font-medium">{finding.title}</p>
              <p className="mt-1 text-sm leading-6 [overflow-wrap:anywhere]">{finding.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="border-t border-line pt-5 text-sm leading-6 text-soft">
        This is an automatic check at block {report.blockNumber.toLocaleString('en-US')}, not a security audit. It does not prove that a contract is safe.
      </p>
      <Button variant="outline" className="mt-5" onClick={() => onNavigate('/contact')}>Get a full check for $150</Button>
    </Card>
  );
}
