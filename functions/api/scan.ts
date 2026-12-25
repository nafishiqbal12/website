// Runs on Cloudflare at /api/scan. It reads public data from the Base network and stores nothing.
// Set BASE_RPC_URL as a secret in the Cloudflare dashboard to use your own Base provider. Without it, the public nodes are used.
import { createRpc, normalizeAddress, RpcUnavailable, scanContract, withFailover } from '../../src/modules/watch/scanner';
import { createLimit, isSameOrigin, visitor } from '../_lib/http';

type Env = { BASE_RPC_URL?: string };

const PUBLIC_NODES = ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'];
const allow = createLimit({ perVisitor: 10, total: 100, windowMs: 60_000 });

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (status: number, message: string) => reply(status, { ok: false, message });

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  if (!isSameOrigin(request)) return fail(403, 'Open the scanner on our website.');

  const text = await request.text();
  let address: string | null = null;
  try {
    if (text.length <= 1024) address = normalizeAddress(JSON.parse(text)?.address);
  } catch {
    // The address stays empty.
  }
  if (!address) return fail(422, 'Enter a valid address: 0x followed by 40 characters.');
  if (!allow(visitor(request))) return fail(429, 'Too many scans. Wait a minute and try again.');

  // Two providers at most: Cloudflare allows 50 outside requests for each scan.
  const providers = [env.BASE_RPC_URL, ...PUBLIC_NODES].filter((url): url is string => Boolean(url)).slice(0, 2);
  try {
    return reply(200, { ok: true, report: await scanContract(withFailover(providers.map((url) => createRpc(url))), address) });
  } catch (error) {
    if (error instanceof RpcUnavailable) return fail(502, 'We could not read the Base network. Try again soon.');
    console.error('Scan failed:', error instanceof Error ? error.message : 'unknown error');
    return fail(500, 'The scan failed.');
  }
}
