import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Alert, Badge, Card } from '../../components/ui';
import {
  listProjectDeliveryActivations,
  listProjectDeploymentRecords,
  listProjectEntitlements,
  listProjectHandoverRecords,
  listProjectImplementationRecords,
  listProjectObservationRecords,
  listProjectOngoingServiceRecords,
  listProjectStabilizationRecords,
} from '../../lib/organizations/data';

type StepRecord = { id: string; status: string; statusReason?: string | null; createdAt: string };

const STEPS = [
  { title: 'Payment confirmed', text: 'We match your payment to the service.' },
  { title: 'Work activated', text: 'We check access and approvals, then we start.' },
  { title: 'Build', text: 'We do the agreed work.' },
  { title: 'Release', text: 'We check the rollback plan, then release.' },
  { title: 'Observation', text: 'We watch the result for 30 days.' },
  { title: 'Fixes', text: 'We fix what we find within the agreed scope.' },
  { title: 'Handover', text: 'You receive the documents and access.' },
];

async function loadSteps(projectId: string): Promise<{ steps: StepRecord[][]; ongoing: StepRecord[]; error: string | null }> {
  const [entitlements, activations, builds, releases, observations, fixes, handovers, ongoing] = await Promise.all([
    listProjectEntitlements(projectId),
    listProjectDeliveryActivations(projectId),
    listProjectImplementationRecords(projectId),
    listProjectDeploymentRecords(projectId),
    listProjectObservationRecords(projectId),
    listProjectStabilizationRecords(projectId),
    listProjectHandoverRecords(projectId),
    listProjectOngoingServiceRecords(projectId),
  ]);
  const failed = [entitlements, activations, builds, releases, observations, fixes, handovers, ongoing].find((result) => result.error);
  return {
    steps: [entitlements.entitlements, activations.activations, builds.records, releases.records, observations.records, fixes.records, handovers.records],
    ongoing: ongoing.records,
    error: failed?.error?.message ?? null,
  };
}

function tone(status: string) {
  if (status === 'COMPLETED') return 'success';
  return status === 'PAUSED' ? 'warning' : ['CANCELLED', 'FAILED', 'REVOKED'].includes(status) ? 'danger' : 'info';
}

function Records({ records }: { records: StepRecord[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {records.map((record) => (
        <li key={record.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Badge tone={tone(record.status)}>{record.status}</Badge>
          <span className="text-soft">Since {new Date(record.createdAt).toLocaleDateString()}</span>
          {record.statusReason ? <span className="basis-full">{record.statusReason}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** All delivery steps of a project in one list, so the client sees the current one at a glance. */
export function DeliveryPanel({ projectId }: { projectId: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadSteps>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadSteps(projectId).then((result) => { if (!cancelled) setData(result); });
    return () => { cancelled = true; };
  }, [projectId]);

  return (
    <Card>
      <h2 className="text-xl font-semibold">Delivery</h2>
      {data?.error ? <Alert className="mt-4" title="Could not load every step" tone="danger">{data.error}</Alert> : null}
      <ol className="mt-5">
        {STEPS.map((step, index) => {
          const records = data?.steps[index] ?? [];
          const reached = records.length > 0;
          const done = reached && (records.every((record) => record.status === 'COMPLETED') || data!.steps.slice(index + 1).some((later) => later.length > 0));
          return (
            <li key={step.title} className="flex gap-4 border-t border-line py-4">
              <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${done ? 'bg-button text-white' : reached ? 'bg-accent' : 'bg-panel'}`}>{done ? <Check size={16} /> : index + 1}</span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold leading-7">{step.title}</h3>
                <p className="text-soft">{step.text}</p>
                {reached ? <Records records={records} /> : null}
              </div>
            </li>
          );
        })}
      </ol>
      {data?.ongoing.length ? <div className="border-t border-line pt-4"><h3 className="font-semibold">Ongoing service</h3><Records records={data.ongoing} /></div> : null}
    </Card>
  );
}
