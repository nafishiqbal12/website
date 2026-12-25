// Read-only contract scanner. No keys, no transactions, no dependencies:
// it only needs a function that performs JSON-RPC reads, so it can be unit tested.

export const BASE_CHAIN_ID = 8453;

const BLOCKS_BEHIND = 3;

const ZERO_ADDRESS = `0x${'0'.repeat(40)}`;

const SLOTS = {
  implementation: '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc', // EIP-1967
  admin: '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103', // EIP-1967
  beacon: '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50', // EIP-1967
  legacyImplementation: '0x7050c9e0f4ca769c69bd3a8ef740bc37934f8e2c036e5a723fd8ee048ed3f8c3', // ZeppelinOS
  legacyAdmin: '0x10d6a54a4754c8869d6886b5f5d7fbfa5b4522237ea5c60d11bc4e7a1ff9390b', // ZeppelinOS
  proxiable: '0xc5f16f0fcc639fa48a6947836d9850f504798523bf8c9a3a87d5876cf622bcf7', // EIP-1822
} as const;

const CALLS = {
  owner: '0x8da5cb5b',
  paused: '0x5c975abb',
  getThreshold: '0xe75235b8',
  getOwners: '0xa0e67e2b',
  supportsAccessControl: `0x01ffc9a77965db0b${'0'.repeat(56)}`,
  supportsInvalidInterface: `0x01ffc9a7ffffffff${'0'.repeat(56)}`,
} as const;

export type AccountKind = 'none' | 'wallet' | 'multisig' | 'contract';

export type Controller = {
  address: string;
  kind: AccountKind;
  threshold?: number;
  signers?: number;
};

export type ProxyKind = 'eip1967' | 'beacon' | 'eip1822' | 'zeppelinos' | 'minimal';

export type FindingSeverity = 'high' | 'medium' | 'info' | 'good';

export type Finding = { id: string; severity: FindingSeverity; title: string; detail: string };

export type ScanReport = {
  chainId: number;
  address: string;
  blockNumber: number;
  isContract: boolean;
  proxy: { kind: ProxyKind; implementation: string | null; admin: Controller | null } | null;
  owner: Controller | null;
  paused: boolean | null;
  hasAccessControl: boolean;
  findings: Finding[];
};

export type RpcRequest = (method: string, params: unknown[]) => Promise<unknown>;

/** The node answered, and the answer is that the call itself failed (for example a revert). */
export class RpcCallReverted extends Error {}
/** The node could not be reached or gave an unusable answer. Never treat this as "not found". */
export class RpcUnavailable extends Error {}

export function normalizeAddress(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^0x[0-9a-fA-F]{40}$/.test(trimmed) ? trimmed.toLowerCase() : null;
}

type RpcAnswer = { id?: unknown; result?: unknown; error?: { code?: number; message?: string } };
type WaitingCall = { method: string; params: unknown[]; resolve: (value: unknown) => void; reject: (error: Error) => void };

function settle(call: WaitingCall, answer: RpcAnswer | undefined) {
  if (answer?.error) {
    const callFailed = answer.error.code === 3 || /revert|invalid opcode|out of gas|stack underflow|bad jump/i.test(answer.error.message ?? '');
    if (call.method === 'eth_call' && callFailed) return call.reject(new RpcCallReverted('Call reverted.'));
    return call.reject(new RpcUnavailable(`code ${answer.error.code}: ${String(answer.error.message).slice(0, 80)}`));
  }
  if (answer?.result === undefined || answer.result === null) return call.reject(new RpcUnavailable('RPC returned no result.'));
  return call.resolve(answer.result);
}

/** Calls made at the same moment travel in one request, because public nodes refuse many requests at once. */
export function createRpc(url: string, fetchImpl: typeof fetch = fetch, timeoutMs = 8000): RpcRequest {
  let waiting: WaitingCall[] = [];

  async function send() {
    const calls = waiting;
    waiting = [];
    const messages = calls.map(({ method, params }, id) => ({ jsonrpc: '2.0', id, method, params }));
    let status = 'no answer';
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(calls.length === 1 ? messages[0] : messages),
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = `HTTP ${response.status}`;
      const payload = (await response.json()) as RpcAnswer | RpcAnswer[] | null;
      // The answers of a batch can come in any order. One answer to a batch means that the node refused all of it.
      calls.forEach((call, id) => settle(call, Array.isArray(payload) ? payload.find((answer) => answer?.id === id) : calls.length === 1 ? payload ?? undefined : undefined));
    } catch (error) {
      const reason = `${status}, ${error instanceof Error ? error.name : 'error'}`;
      for (const call of calls) call.reject(new RpcUnavailable(reason));
    }
  }

  return (method, params) =>
    new Promise((resolve, reject) => {
      if (waiting.length === 0) setTimeout(() => void send(), 0);
      waiting.push({ method, params, resolve, reject });
    });
}

/** Uses the first provider until it fails, then stays with the next one. A revert is a real answer, so it does not trigger failover. */
export function withFailover(providers: RpcRequest[]): RpcRequest {
  let current = 0;
  return async (method, params) => {
    let lastError: unknown = new RpcUnavailable('No RPC provider is available.');
    for (let index = current; index < providers.length; index += 1) {
      try {
        return await providers[index](method, params);
      } catch (error) {
        if (error instanceof RpcCallReverted) throw error;
        lastError = error;
        current = Math.max(current, index + 1);
        console.warn(`Base provider ${index + 1} of ${providers.length} failed for ${method}: ${error instanceof Error ? error.message : 'unknown'}`);
      }
    }
    throw lastError;
  };
}

function word(data: string, index: number): string | null {
  const start = 2 + index * 64;
  const value = data.slice(start, start + 64);
  return /^[0-9a-fA-F]{64}$/.test(value) ? value : null;
}

function wordToAddress(value: string | null): string | null {
  if (!value || !/^0{24}/.test(value)) return null;
  return `0x${value.slice(24).toLowerCase()}`;
}

function wordToNumber(value: string | null): number | null {
  if (!value) return null;
  const parsed = BigInt(`0x${value}`);
  return parsed <= 1_000_000n ? Number(parsed) : null;
}

export async function scanContract(rpc: RpcRequest, address: string): Promise<ScanReport> {
  const [chain, newest] = await Promise.all([rpc('eth_chainId', []), rpc('eth_blockNumber', [])]);
  const chainId = Number(chain);
  if (chainId !== BASE_CHAIN_ID) throw new RpcUnavailable('RPC is connected to the wrong chain.');

  // Every read uses the same block, so the report describes one moment.
  // It is a few seconds old, because some nodes of a provider can be slightly behind.
  const latest = Number(newest);
  if (!Number.isSafeInteger(latest) || latest < BLOCKS_BEHIND) throw new RpcUnavailable('RPC returned no block number.');
  const block = `0x${(latest - BLOCKS_BEHIND).toString(16)}`;

  const call = async (to: string, data: string): Promise<string | null> => {
    try {
      return String(await rpc('eth_call', [{ to, data }, block]));
    } catch (error) {
      if (error instanceof RpcCallReverted) return null;
      throw error;
    }
  };
  const slotAddress = async (slot: string): Promise<string | null> => {
    const found = wordToAddress(word(String(await rpc('eth_getStorageAt', [address, slot, block])), 0));
    return found && found !== ZERO_ADDRESS ? found : null;
  };
  const getCode = async (target: string) => String(await rpc('eth_getCode', [target, block])).toLowerCase();
  // An EIP-7702 delegated wallet has a short 0xef0100 marker as code, but a private key still controls it.
  const isWalletCode = (code: string) => code === '0x' || code.startsWith('0xef0100');

  const describe = async (target: string): Promise<Controller> => {
    if (target === ZERO_ADDRESS) return { address: target, kind: 'none' };
    if (isWalletCode(await getCode(target))) return { address: target, kind: 'wallet' };

    const [thresholdData, ownersData] = await Promise.all([call(target, CALLS.getThreshold), call(target, CALLS.getOwners)]);
    const threshold = thresholdData ? wordToNumber(word(thresholdData, 0)) : null;
    const signers = ownersData && wordToNumber(word(ownersData, 0)) === 32 ? wordToNumber(word(ownersData, 1)) : null;
    if (threshold && signers && threshold <= signers) return { address: target, kind: 'multisig', threshold, signers };
    return { address: target, kind: 'contract' };
  };

  const code = await getCode(address);
  const report: ScanReport = {
    chainId,
    address,
    blockNumber: Number(block),
    isContract: !isWalletCode(code),
    proxy: null,
    owner: null,
    paused: null,
    hasAccessControl: false,
    findings: [],
  };

  if (report.isContract) {
    const [implementation, admin, beacon, legacyImplementation, legacyAdmin, proxiable, ownerData, pausedData, accessData, invalidData] =
      await Promise.all([
        slotAddress(SLOTS.implementation),
        slotAddress(SLOTS.admin),
        slotAddress(SLOTS.beacon),
        slotAddress(SLOTS.legacyImplementation),
        slotAddress(SLOTS.legacyAdmin),
        slotAddress(SLOTS.proxiable),
        call(address, CALLS.owner),
        call(address, CALLS.paused),
        call(address, CALLS.supportsAccessControl),
        call(address, CALLS.supportsInvalidInterface),
      ]);

    const minimal = code.match(/^0x363d3d373d3d3d363d73([0-9a-f]{40})5af43d82803e903d91602b57fd5bf3$/);
    const adminController = async (value: string | null) => (value ? describe(value) : null);
    if (implementation) report.proxy = { kind: 'eip1967', implementation, admin: await adminController(admin) };
    else if (beacon) report.proxy = { kind: 'beacon', implementation: null, admin: await describe(beacon) };
    else if (legacyImplementation) report.proxy = { kind: 'zeppelinos', implementation: legacyImplementation, admin: await adminController(legacyAdmin) };
    else if (proxiable) report.proxy = { kind: 'eip1822', implementation: proxiable, admin: null };
    else if (minimal) report.proxy = { kind: 'minimal', implementation: `0x${minimal[1]}`, admin: null };

    const isSingleWord = (data: string | null): data is string => data !== null && data.length === 66;
    const ownerAddress = isSingleWord(ownerData) ? wordToAddress(word(ownerData, 0)) : null;
    if (ownerAddress) report.owner = await describe(ownerAddress);

    const pausedValue = isSingleWord(pausedData) ? wordToNumber(word(pausedData, 0)) : null;
    report.paused = pausedValue === 0 ? false : pausedValue === 1 ? true : null;

    const supports = (data: string | null) => isSingleWord(data) && wordToNumber(word(data, 0)) === 1;
    report.hasAccessControl = supports(accessData) && !supports(invalidData);
  }

  report.findings = buildFindings(report);
  return report;
}

function controllerFinding(id: string, role: string, controller: Controller): Finding {
  switch (controller.kind) {
    case 'wallet':
      return { id, severity: 'high', title: `One wallet is the ${role}`, detail: `If the key of ${controller.address} is stolen, the attacker gets every power the ${role} has. The network does not show how that key is kept.` };
    case 'multisig':
      return controller.threshold === 1
        ? { id, severity: 'high', title: `The ${role} is a multisig that needs only 1 signature`, detail: `Any one of its ${controller.signers} signers can act alone.` }
        : { id, severity: 'good', title: `The ${role} is a ${controller.threshold}-of-${controller.signers} multisig`, detail: 'It answers like a Safe wallet. Check that the signers are different people.' };
    case 'none':
      return { id, severity: 'info', title: `No active ${role}`, detail: `The ${role} is the zero address. Other roles may still have control.` };
    default:
      return { id, severity: 'medium', title: `Another contract is the ${role}`, detail: `${controller.address} may be a timelock, a governor or a custom contract. Check who controls it.` };
  }
}

export function buildFindings(report: Omit<ScanReport, 'findings'>): Finding[] {
  if (!report.isContract) {
    return [{ id: 'not-contract', severity: 'info', title: 'This is a wallet, not a contract', detail: 'No contract is deployed at this address on Base. Check the address and the network.' }];
  }

  const findings: Finding[] = [];
  const { proxy, owner } = report;

  if (!proxy) {
    findings.push({ id: 'no-standard-proxy', severity: 'info', title: 'No standard proxy found', detail: 'We check the common proxy patterns only. A custom upgrade path is still possible.' });
  } else if (proxy.kind === 'minimal') {
    findings.push({ id: 'minimal-proxy', severity: 'info', title: 'Minimal proxy (clone)', detail: `It always runs the code at ${proxy.implementation}.` });
  } else {
    findings.push({ id: 'upgradeable', severity: 'medium', title: 'The contract code can probably be changed', detail: 'This is a standard proxy. Watch for upgrades, because one can replace all the logic.' });
    if (proxy.admin) findings.push(controllerFinding('proxy-admin', proxy.kind === 'beacon' ? 'upgrade beacon' : 'proxy admin', proxy.admin));
  }

  if (owner) findings.push(controllerFinding('owner', 'owner', owner));
  else findings.push({ id: 'no-owner', severity: 'info', title: 'No owner() function found', detail: 'Control may use roles or a custom design.' });

  if (report.hasAccessControl) {
    findings.push({ id: 'access-control', severity: 'info', title: 'Uses role-based access', detail: 'Several accounts may hold power. This scan does not list the role holders.' });
  }
  if (report.paused === true) findings.push({ id: 'paused', severity: 'high', title: 'The contract is paused', detail: 'Some functions are blocked right now.' });
  if (report.paused === false) findings.push({ id: 'pausable', severity: 'info', title: 'The contract can report a paused state', detail: 'It is not paused now.' });

  const order: FindingSeverity[] = ['high', 'medium', 'info', 'good'];
  return findings.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
}
