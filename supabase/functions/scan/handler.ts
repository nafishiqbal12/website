import { normalizeAddress, RpcUnavailable, scanContract, type RpcRequest } from '../_shared/scanner.ts';

export type ScanDependencies = {
  rpc: RpcRequest;
  /** Returns false when the caller is over the limit. Throws when the limit cannot be checked. */
  consumeQuota: (clientKey: string) => Promise<boolean>;
};

const MAX_BODY_LENGTH = 1024;

function jsonError(status: number, code: string, message: string) {
  return Response.json({ ok: false, error: { code, message } }, { status });
}

export async function clientKey(request: Request, salt: string): Promise<string> {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function createScanHandler(dependencies: ScanDependencies, salt: string) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') return jsonError(405, 'METHOD_NOT_ALLOWED', 'Use POST.');

    const raw = await request.text();
    if (raw.length > MAX_BODY_LENGTH) return jsonError(413, 'BODY_TOO_LARGE', 'The request is too large.');
    let body: { address?: unknown } | null = null;
    try {
      body = JSON.parse(raw);
    } catch {
      // Falls through to the address error below.
    }
    const address = normalizeAddress(body?.address);
    if (!address) return jsonError(422, 'INVALID_ADDRESS', 'Enter a valid address: 0x followed by 40 characters.');

    try {
      if (!(await dependencies.consumeQuota(await clientKey(request, salt)))) {
        return jsonError(429, 'RATE_LIMITED', 'Too many scans. Wait a minute and try again.');
      }
    } catch {
      return jsonError(503, 'UNAVAILABLE', 'The scanner is not available right now.');
    }

    try {
      return Response.json({ ok: true, report: await scanContract(dependencies.rpc, address) });
    } catch (error) {
      if (error instanceof RpcUnavailable) return jsonError(502, 'RPC_UNAVAILABLE', 'We could not read the Base network. Try again soon.');
      console.error('scan failed', error instanceof Error ? error.message : 'unknown error');
      return jsonError(500, 'INTERNAL', 'The scan failed.');
    }
  };
}
