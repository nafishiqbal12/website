import type { ScanReport } from '../../../supabase/functions/_shared/scanner.ts';
import { supabase } from '../../lib/supabase/client';

export type ScanOutcome = { ok: true; report: ScanReport } | { ok: false; message: string };

const FALLBACK_MESSAGE = 'The scan did not finish. Try again soon.';

export async function requestScan(address: string): Promise<ScanOutcome> {
  if (!supabase) return { ok: false, message: 'The scanner is not connected in this environment.' };

  const { data, error } = await supabase.functions.invoke('scan', { body: { address } });
  if (!error && data?.ok) return { ok: true, report: data.report as ScanReport };

  // Error responses carry a safe message in the body.
  const response = (error as { context?: unknown } | null)?.context;
  if (response instanceof Response) {
    const body = await response.json().catch(() => null);
    if (typeof body?.error?.message === 'string') return { ok: false, message: body.error.message };
  }
  return { ok: false, message: FALLBACK_MESSAGE };
}
