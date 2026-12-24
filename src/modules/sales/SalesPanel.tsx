import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, LoadingState } from '../../components/ui';
import {
  acceptAgreement, acceptProposal, createAgreement, createAgreementVersion, createPaymentObligation, createProposal,
  createProposalVersion, issueProposal, listAgreements, listAgreementVersions, listCatalogServices, listPaymentObligations,
  listProjectServices, listProposalItems, listProposals, listProposalVersions, listServiceOfferings, withdrawProposal,
} from '../../lib/organizations/data';
import type { Agreement, AgreementVersion, Project, Proposal, ProposalItem, ProposalStatus, ProposalVersion } from '../../lib/organizations/types';
import { formatAmount, formatDay, isOutOfDate, proposalTotal } from './money';
import { ProposalView } from './ProposalView';
import { AgreementForm, PaymentForm, ProposalForm, type PaymentInput, type PricedService, type ProposalInput } from './StaffForms';

const STATUS: Record<ProposalStatus, { label: string; tone: 'default' | 'info' | 'success' | 'warning' }> = {
  DRAFT: { label: 'Draft', tone: 'default' },
  INTERNAL_REVIEW: { label: 'In review', tone: 'default' },
  SENT: { label: 'Waiting for acceptance', tone: 'warning' },
  VIEWED: { label: 'Waiting for acceptance', tone: 'warning' },
  CHANGES_REQUESTED: { label: 'Changes requested', tone: 'warning' },
  ACCEPTED: { label: 'Accepted', tone: 'success' },
  REJECTED: { label: 'Declined', tone: 'default' },
  EXPIRED: { label: 'Expired', tone: 'default' },
  CANCELLED: { label: 'Withdrawn', tone: 'default' },
};
const EDITABLE: ProposalStatus[] = ['DRAFT', 'CHANGES_REQUESTED'];
const CLOSED: ProposalStatus[] = ['REJECTED', 'EXPIRED', 'CANCELLED'];

type Details = { version: ProposalVersion | null; items: ProposalItem[]; agreement: Agreement | null; terms: AgreementVersion | null; requested: number };
type SalesPanelProps = { project: Project; isStaff: boolean; isOwner: boolean; onPaymentCreated: () => void };

/** Turns the first failed step into an error, so that later steps never run after it. */
function must<T extends { error: Error | null }>(result: T): T {
  if (result.error) throw result.error;
  return result;
}

export function SalesPanel({ project, isStaff, isOwner, onPaymentCreated }: SalesPanelProps) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [services, setServices] = useState<PricedService[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [startNew, setStartNew] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async (preferredId?: string) => {
    const [proposalResult, agreementResult, serviceResult, offeringResult, catalogResult, paymentResult] = await Promise.all([
      listProposals(project.organizationId, project.id), listAgreements(project.organizationId, project.id), listProjectServices(project.id),
      listServiceOfferings(), listCatalogServices(), listPaymentObligations(project.organizationId, project.id),
    ]);
    [proposalResult, agreementResult, serviceResult, offeringResult, catalogResult, paymentResult].forEach(must);

    setServices(serviceResult.services.filter((item) => item.status !== 'CANCELLED').map((item) => {
      const offering = offeringResult.offerings.find((entry) => entry.id === item.offeringId);
      const service = catalogResult.services.find((entry) => entry.id === offering?.serviceId);
      return { id: item.id, name: service?.name ?? 'Service', detail: offering?.name ?? '' };
    }));
    setProposals(proposalResult.proposals);

    const proposal = proposalResult.proposals.find((item) => item.id === preferredId) ?? proposalResult.proposals[0];
    setSelectedId(proposal?.id ?? null);
    if (!proposal) {
      setDetails(null);
      return;
    }
    const { versions } = must(await listProposalVersions(proposal.id));
    const version = versions.find((item) => item.id === proposal.currentVersionId) ?? null;
    const agreement = agreementResult.agreements.find((item) => version && item.sourceProposalVersionId === version.id) ?? null;
    const [itemResult, termsResult] = await Promise.all([
      version ? listProposalItems(version.id) : { items: [], error: null },
      agreement ? listAgreementVersions(agreement.id) : { versions: [], error: null },
    ]);
    must(itemResult);
    must(termsResult);
    setDetails({
      version,
      items: itemResult.items,
      agreement,
      terms: termsResult.versions[0] ?? null,
      requested: paymentResult.obligations
        .filter((item) => item.proposalVersionId === version?.id && item.status === 'PENDING')
        .reduce((sum, item) => sum + Number(item.amountMinor), 0),
    });
  }, [project.id, project.organizationId]);

  const showError = (cause: unknown) => setError(cause instanceof Error || (cause && typeof cause === 'object' && 'message' in cause) ? String((cause as Error).message) : 'Something went wrong. Try again.');

  useEffect(() => {
    let active = true;
    setLoading(true);
    load().catch((cause) => { if (active) showError(cause); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  const run = async (success: string, action: () => Promise<string | void>) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const nextId = await action();
      setMessage(success);
      setStartNew(false);
      setConfirmWithdraw(false);
      await load(nextId ?? selectedId ?? undefined);
    } catch (cause) {
      showError(cause);
    } finally {
      setSaving(false);
    }
  };

  const proposal = proposals.find((item) => item.id === selectedId) ?? null;
  const { version, items, agreement, terms, requested } = details ?? { version: null, items: [], agreement: null, terms: null, requested: 0 };
  const total = version ? proposalTotal(version) : null;
  const isOpen = proposal?.status === 'SENT' || proposal?.status === 'VIEWED';
  const remaining = (total ?? 0) - requested;

  const sendProposal = (input: ProposalInput) => run('Proposal sent. The organization owner can accept it now.', async () => {
    // A draft from a failed attempt is used again, so no empty proposals stay behind.
    const draft = proposals.find((item) => EDITABLE.includes(item.status));
    const target = draft ?? must(await createProposal({ organizationId: project.organizationId, projectId: project.id, validUntil: input.validUntil })).proposal!;
    const created = must(await createProposalVersion({
      proposalId: target.id,
      contentChecksum: 'set-by-database',
      validUntil: input.validUntil,
      scopeSnapshot: { notes: input.notes },
      commercialSnapshot: { currency: 'USD', total_minor: input.totalMinor },
      items: input.prices.map((price, index) => ({ project_service_id: price.serviceId, commercial_snapshot: { price_minor: price.priceMinor }, sort_order: index })),
    })).version!;
    must(await issueProposal(target.id, created.versionNumber));
    return target.id;
  });

  const sendAgreement = (text: string) => run('Agreement sent. The organization owner can accept it now.', async () => {
    const target = agreement ?? must(await createAgreement({
      organizationId: project.organizationId, projectId: project.id, proposalId: proposal!.id, sourceProposalVersionId: version!.id,
      termsSnapshot: {}, contentChecksum: 'set-by-database',
    })).agreement!;
    must(await createAgreementVersion({ agreementId: target.id, termsSnapshot: { text }, contentChecksum: 'set-by-database' }));
  });

  const requestPayment = (input: PaymentInput) => run('Payment request created. The customer can pay it below.', async () => {
    must(await createPaymentObligation({
      organizationId: project.organizationId, projectId: project.id, proposalId: proposal!.id, proposalVersionId: version!.id,
      agreementId: agreement!.id, agreementVersionId: terms!.id, amountMinor: String(input.amountMinor), paymentPurpose: 'IMPLEMENTATION',
      scheduleType: input.scheduleType, dueAt: input.dueAt, idempotencyKey: `payment-${crypto.randomUUID()}`,
    }));
    onPaymentCreated();
  });

  const choose = async (id: string) => {
    setError(null);
    setMessage(null);
    setConfirmWithdraw(false);
    await load(id).catch(showError);
  };

  const needsProposal = isStaff && (startNew || !proposal || EDITABLE.includes(proposal.status) || CLOSED.includes(proposal.status));
  const termsText = typeof terms?.termsSnapshot.text === 'string' ? terms.termsSnapshot.text : '';

  return (
    <Card className="xl:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Proposal and agreement</h2>
        {proposal ? <Badge tone={STATUS[proposal.status].tone}>{STATUS[proposal.status].label}</Badge> : null}
      </div>

      <div className="mt-4 space-y-4" aria-live="polite">
        {error ? <Alert title="That did not work" tone="danger">{error}</Alert> : null}
        {message ? <Alert title="Done" tone="success">{message}</Alert> : null}
      </div>

      {loading ? <div className="mt-5"><LoadingState label="Loading the proposal…" /></div> : (
        <div className="mt-5 space-y-8">
          {proposals.length > 1 ? (
            <label className="block max-w-sm">
              <span className="mb-2 block text-sm font-medium text-slate-200">Proposal</span>
              <select className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" value={selectedId ?? ''} onChange={(event) => void choose(event.target.value)}>
                {proposals.map((item) => <option key={item.id} value={item.id}>{formatDay(item.createdAt)}, {STATUS[item.status].label.toLowerCase()}</option>)}
              </select>
            </label>
          ) : null}

          {!proposal && !isStaff ? (
            <p className="leading-7 text-slate-300">{services.length ? 'We are preparing your proposal. You will see the price here before you decide.' : 'Request a service above. We will then prepare a proposal with a price.'}</p>
          ) : null}

          {proposal && version && !EDITABLE.includes(proposal.status) ? (
            <section aria-label="Proposal">
              <ProposalView version={version} items={items} />
              {isOpen && isOwner && total !== null && !isOutOfDate(version) ? (
                <Button className="mt-5" disabled={saving} onClick={() => run('You accepted the proposal. We will send the agreement next.', async () => { must(await acceptProposal(proposal.id, version.versionNumber)); })}>
                  <CheckCircle2 size={16} aria-hidden="true" /> Accept proposal for {formatAmount(total)}
                </Button>
              ) : null}
              {isOpen && !isOwner && !isStaff ? <p className="mt-4 text-sm text-slate-400">Only the organization owner can accept the proposal.</p> : null}
              {isOpen && isStaff ? (
                confirmWithdraw ? (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <p className="text-sm text-slate-300">The customer will no longer be able to accept it.</p>
                    <Button size="sm" variant="secondary" disabled={saving} onClick={() => run('Proposal withdrawn. You can prepare a new one.', async () => { must(await withdrawProposal(proposal.id)); })}>Withdraw proposal</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmWithdraw(false)}>Keep it</Button>
                  </div>
                ) : <Button className="mt-5" size="sm" variant="outline" onClick={() => setConfirmWithdraw(true)}>Withdraw…</Button>
              ) : null}
            </section>
          ) : null}

          {proposal?.status === 'ACCEPTED' && version ? (
            <section aria-label="Agreement">
              {terms ? (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-semibold text-slate-50">Agreement</h3>
                    <Badge tone={terms.status === 'ACTIVE' ? 'success' : 'warning'}>{terms.status === 'ACTIVE' ? 'Accepted' : 'Waiting for acceptance'}</Badge>
                  </div>
                  {termsText ? (
                    <div tabIndex={0} role="region" aria-label="Agreement terms" className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/50 p-4 leading-7 text-slate-300 [overflow-wrap:anywhere]">{termsText}</div>
                  ) : <Alert className="mt-3" tone="warning" title="This agreement has no terms">Do not accept it. Ask BlockWaveLab for a new one.</Alert>}
                  {agreement?.status !== 'ACTIVE' && isOwner && termsText ? (
                    <Button className="mt-5" disabled={saving} onClick={() => run('You accepted the agreement. Your payment will appear below when it is ready.', async () => { must(await acceptAgreement({ agreementId: agreement!.id, agreementVersionId: terms.id, idempotencyKey: `accept-${terms.id}` })); })}>
                      <CheckCircle2 size={16} aria-hidden="true" /> Accept agreement
                    </Button>
                  ) : null}
                </>
              ) : isStaff ? <AgreementForm saving={saving} onSubmit={sendAgreement} /> : <p className="leading-7 text-slate-300">Proposal accepted. We are preparing the agreement.</p>}
            </section>
          ) : null}

          {isStaff && agreement?.status === 'ACTIVE' && terms?.status === 'ACTIVE' && total !== null ? (
            remaining > 0
              ? <PaymentForm key={remaining} remaining={remaining} total={total} saving={saving} onSubmit={requestPayment} />
              : <p className="text-sm text-slate-400">The full amount of {formatAmount(total)} is already requested.</p>
          ) : null}

          {needsProposal ? (
            services.length ? <ProposalForm services={services} saving={saving} onSubmit={sendProposal} /> : <p className="text-sm text-slate-400">The customer has not requested a service yet.</p>
          ) : null}
          {isStaff && proposal?.status === 'ACCEPTED' && !startNew ? <Button size="sm" variant="ghost" onClick={() => setStartNew(true)}>Prepare another proposal</Button> : null}
        </div>
      )}
    </Card>
  );
}
