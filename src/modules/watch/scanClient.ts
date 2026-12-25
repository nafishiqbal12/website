import type { ScanReport } from './scanner';

export type ScanOutcome = { ok: true; report: ScanReport } | { ok: false; message: string };

/** functions/api/scan.ts answers this request. */
export async function requestScan(address: string, send: typeof fetch = fetch): Promise<ScanOutcome> {
  const response = await send('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
    signal: AbortSignal.timeout(30_000),
  });
  // A host without the function can answer with a normal page, so the answer itself is checked.
  const answer = await response.json().catch(() => null);
  if (answer?.ok === true && answer.report) return { ok: true, report: answer.report };
  return { ok: false, message: typeof answer?.message === 'string' ? answer.message : 'The scan did not finish. Try again soon.' };
}
