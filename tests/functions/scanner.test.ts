import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createRpc, normalizeAddress, RpcCallReverted, RpcUnavailable, scanContract, withFailover, type RpcRequest,
} from '../../src/modules/watch/scanner';
import { createLimit } from '../../functions/_lib/http';
import { onRequestPost } from '../../functions/api/scan';
import { requestScan } from '../../src/modules/watch/scanClient';
import { parseAllowedOrigins, withCors } from '../../supabase/functions/_shared/cors.ts';

const addr = (digit: string) => `0x${digit.repeat(40)}`;
const pad = (hex: string) => hex.replace(/^0x/, '').padStart(64, '0');
const TARGET = addr('a');
const OWNER = addr('b');
const IMPL = addr('c');
const ADMIN = addr('d');
const EIP1967 = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
const EIP1967_ADMIN = '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103';
const ZOS = '0x7050c9e0f4ca769c69bd3a8ef740bc37934f8e2c036e5a723fd8ee048ed3f8c3';

type Chain = { code?: Record<string, string>; slots?: Record<string, string>; calls?: Record<string, string>; chainId?: string };

function fakeRpc({ code = {}, slots = {}, calls = {}, chainId = '0x2105' }: Chain): RpcRequest {
  return async (method, params) => {
    if (method === 'eth_chainId') return chainId;
    if (method === 'eth_blockNumber') return '0x10';
    if (method === 'eth_getCode') return code[params[0] as string] ?? '0x';
    if (method === 'eth_getStorageAt') return `0x${pad(slots[params[1] as string] ?? '0')}`;
    const { to, data } = params[0] as { to: string; data: string };
    const result = calls[`${to}:${data.slice(0, 10)}`] ?? calls[`${to}:${data}`];
    if (result === undefined) throw new RpcCallReverted();
    return result;
  };
}
const ids = (report: { findings: { id: string; severity: string }[] }) => Object.fromEntries(report.findings.map((f) => [f.id, f.severity]));

describe('scanContract', () => {
  it('flags a contract owned by one wallet', async () => {
    const report = await scanContract(fakeRpc({ code: { [TARGET]: '0x60' }, calls: { [`${TARGET}:0x8da5cb5b`]: `0x${pad(OWNER)}` } }), TARGET);
    expect(report.owner).toEqual({ address: OWNER, kind: 'wallet' });
    expect(ids(report).owner).toBe('high');
    expect(report.proxy).toBeNull();
    expect(report.blockNumber).toBe(13);
  });

  it('treats an EIP-7702 delegated wallet as a wallet', async () => {
    const report = await scanContract(fakeRpc({ code: { [TARGET]: '0x60', [OWNER]: `0xef0100${'1'.repeat(40)}` }, calls: { [`${TARGET}:0x8da5cb5b`]: `0x${pad(OWNER)}` } }), TARGET);
    expect(report.owner?.kind).toBe('wallet');
  });

  it('recognises a 2-of-3 multisig and flags a 1-of-3', async () => {
    const chain = (threshold: string) => fakeRpc({
      code: { [TARGET]: '0x60', [OWNER]: '0x60' },
      calls: {
        [`${TARGET}:0x8da5cb5b`]: `0x${pad(OWNER)}`,
        [`${OWNER}:0xe75235b8`]: `0x${pad(threshold)}`,
        [`${OWNER}:0xa0e67e2b`]: `0x${pad('20')}${pad('3')}${pad(addr('1'))}${pad(addr('2'))}${pad(addr('3'))}`,
      },
    });
    const safe = await scanContract(chain('2'), TARGET);
    expect(safe.owner).toMatchObject({ kind: 'multisig', threshold: 2, signers: 3 });
    expect(ids(safe).owner).toBe('good');
    expect(ids(await scanContract(chain('1'), TARGET)).owner).toBe('high');
  });

  it('finds EIP-1967 and older OpenZeppelin proxies', async () => {
    const modern = await scanContract(fakeRpc({ code: { [TARGET]: '0x60' }, slots: { [EIP1967]: IMPL, [EIP1967_ADMIN]: ADMIN } }), TARGET);
    expect(modern.proxy).toEqual({ kind: 'eip1967', implementation: IMPL, admin: { address: ADMIN, kind: 'wallet' } });
    expect(ids(modern)).toMatchObject({ upgradeable: 'medium', 'proxy-admin': 'high' });
    const older = await scanContract(fakeRpc({ code: { [TARGET]: '0x60' }, slots: { [ZOS]: IMPL } }), TARGET);
    expect(older.proxy?.kind).toBe('zeppelinos');
  });

  it('reports paused state, minimal proxies, renounced owners and plain wallets', async () => {
    const paused = await scanContract(fakeRpc({ code: { [TARGET]: '0x60' }, calls: { [`${TARGET}:0x5c975abb`]: `0x${pad('1')}`, [`${TARGET}:0x8da5cb5b`]: `0x${pad('0')}` } }), TARGET);
    expect(paused.paused).toBe(true);
    expect(paused.owner?.kind).toBe('none');
    const clone = await scanContract(fakeRpc({ code: { [TARGET]: `0x363d3d373d3d3d363d73${IMPL.slice(2)}5af43d82803e903d91602b57fd5bf3` } }), TARGET);
    expect(clone.proxy).toMatchObject({ kind: 'minimal', implementation: IMPL });
    expect((await scanContract(fakeRpc({}), TARGET)).isContract).toBe(false);
  });

  it('does not trust a contract that answers yes to every interface', async () => {
    const yes = `0x${pad('1')}`;
    const report = await scanContract(fakeRpc({ code: { [TARGET]: '0x60' }, calls: { [`${TARGET}:0x01ffc9a7`]: yes } }), TARGET);
    expect(report.hasAccessControl).toBe(false);
  });

  it('refuses the wrong chain and never hides an outage as a result', async () => {
    await expect(scanContract(fakeRpc({ chainId: '0x1' }), TARGET)).rejects.toBeInstanceOf(RpcUnavailable);
    const base = fakeRpc({ code: { [TARGET]: '0x60' } });
    const flaky: RpcRequest = (method, params) => (method === 'eth_call' ? Promise.reject(new RpcUnavailable()) : base(method, params));
    await expect(scanContract(flaky, TARGET)).rejects.toBeInstanceOf(RpcUnavailable);
  });
});

describe('RPC client', () => {
  const reply = (body: unknown) => (async () => Response.json(body)) as unknown as typeof fetch;
  it('separates a revert from a provider error', async () => {
    await expect(createRpc('http://x', reply({ error: { code: 3, message: 'execution reverted' } }))('eth_call', [])).rejects.toBeInstanceOf(RpcCallReverted);
    await expect(createRpc('http://x', reply({ error: { code: -32005, message: 'rate limit' } }))('eth_call', [])).rejects.toBeInstanceOf(RpcUnavailable);
  });
  it('sends calls of the same moment together, and matches each answer by its id', async () => {
    const send = vi.fn(async (_url: string, options: RequestInit) => Response.json(JSON.parse(options.body as string).map((call: { id: number; method: string }) => ({ id: call.id, result: call.method })).reverse()));
    const rpc = createRpc('http://x', send as unknown as typeof fetch);
    expect(await Promise.all([rpc('a', []), rpc('b', []), rpc('c', [])])).toEqual(['a', 'b', 'c']);
    expect(send).toHaveBeenCalledTimes(1);
    const refused = createRpc('http://x', reply({ error: { code: 31, message: 'batch too large' } }));
    for (const result of await Promise.allSettled([refused('eth_call', []), refused('eth_call', [])])) expect(result).toMatchObject({ status: 'rejected', reason: expect.any(RpcUnavailable) });
  });
  it('fails over on an outage but not on a revert', async () => {
    const down: RpcRequest = async () => { throw new RpcUnavailable(); };
    const revert: RpcRequest = async () => { throw new RpcCallReverted(); };
    const second = vi.fn(async () => 'ok');
    await expect(withFailover([down, second])('m', [])).resolves.toBe('ok');
    second.mockClear();
    await expect(withFailover([revert, second])('m', [])).rejects.toBeInstanceOf(RpcCallReverted);
    expect(second).not.toHaveBeenCalled();
  });
});

describe('scan handler', () => {
  let visitors = 0;
  const post = (body: unknown, { env = {}, ip = `10.1.0.${visitors += 1}`, origin = 'https://site.test' } = {}) =>
    onRequestPost({ env, request: new Request('https://site.test/api/scan', { method: 'POST', headers: { Origin: origin, 'CF-Connecting-IP': ip }, body: JSON.stringify(body) }) });
  /** Plays the network: `down` lists the providers that do not answer. */
  function mockNodes(down: string[] = []) {
    const rpc = fakeRpc({ code: { [TARGET]: '0x60' } });
    const send = vi.fn(async (url: string, options: RequestInit) => {
      if (down.includes(url)) return new Response('busy', { status: 429 });
      const body = JSON.parse(options.body as string);
      const answers = await Promise.all([body].flat().map(async ({ id, method, params }) => {
        try {
          return { id, result: await rpc(method, params) };
        } catch {
          return { id, error: { code: 3, message: 'execution reverted' } };
        }
      }));
      return Response.json(Array.isArray(body) ? answers.reverse() : answers[0]);
    });
    vi.stubGlobal('fetch', send);
    return send;
  }
  afterEach(() => { vi.unstubAllGlobals(); });

  it('refuses other websites and bad addresses before it reads the network', async () => {
    const send = mockNodes();
    expect((await post({ address: TARGET }, { origin: 'https://evil.test' })).status).toBe(403);
    for (const body of [null, {}, { address: 'nope' }, { address: TARGET, more: 'x'.repeat(2000) }]) expect((await post(body)).status).toBe(422);
    expect(send).not.toHaveBeenCalled();
    expect(normalizeAddress(` ${TARGET.toUpperCase().replace('0X', '0x')} `)).toBe(TARGET);
  });

  it('returns a report, and uses the private provider first when there is one', async () => {
    const send = mockNodes();
    const response = await post({ address: TARGET }, { env: { BASE_RPC_URL: 'https://private.test' } });
    expect(await response.json()).toMatchObject({ ok: true, report: { address: TARGET } });
    expect(new Set(send.mock.calls.map(([url]) => url))).toEqual(new Set(['https://private.test']));
  });

  it('moves to the next provider once, and sends few requests', async () => {
    const send = mockNodes(['https://mainnet.base.org']);
    expect((await post({ address: TARGET })).status).toBe(200);
    expect(send.mock.calls.filter(([url]) => url === 'https://mainnet.base.org')).toHaveLength(1);
    expect(send.mock.calls.length).toBeLessThan(6);
  });

  it('says so when no provider answers', async () => {
    mockNodes(['https://mainnet.base.org', 'https://base-rpc.publicnode.com', 'https://1rpc.io/base']);
    const response = await post({ address: TARGET });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, message: 'We could not read the Base network. Try again soon.' });
  });

  it('allows ten scans a minute for one visitor', async () => {
    mockNodes();
    const codes = [];
    for (let count = 0; count < 11; count += 1) codes.push((await post({ address: TARGET }, { ip: '192.0.2.9' })).status);
    expect(codes).toEqual([...Array(10).fill(200), 429]);
    expect((await post({ address: TARGET })).status).toBe(200);
  });

  it('limits everyone together, and starts again in the next window', () => {
    const allow = createLimit({ perVisitor: 2, total: 3, windowMs: 1000 });
    expect(['a', 'a', 'a', 'b', 'c'].map((key) => allow(key, 5000))).toEqual([true, true, false, true, false]);
    expect(allow('a', 6000)).toBe(true);
  });
});

describe('scan request in the browser', () => {
  const answer = (response: Response) => requestScan(TARGET, (async () => response) as typeof fetch);
  it('shows the message of the server, and never treats a normal page as a result', async () => {
    expect(await answer(Response.json({ ok: false, message: 'Too many scans.' }, { status: 429 }))).toEqual({ ok: false, message: 'Too many scans.' });
    expect(await answer(new Response('<!doctype html>'))).toEqual({ ok: false, message: 'The scan did not finish. Try again soon.' });
    expect((await answer(Response.json({ ok: true, report: { address: TARGET } }))).ok).toBe(true);
  });
});

describe('CORS', () => {
  it('answers the preflight for allowed origins only', async () => {
    const preflight = (origin: string) => withCors(new Request('http://x', { method: 'OPTIONS', headers: { origin } }), parseAllowedOrigins(undefined), async () => new Response());
    const allowed = await preflight('https://blockwavelab.pages.dev');
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://blockwavelab.pages.dev');
    expect((await preflight('https://evil.example')).headers.get('access-control-allow-origin')).toBeNull();
  });
});
