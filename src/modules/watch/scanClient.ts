import { createRpc, RpcUnavailable, scanContract, withFailover, type ScanReport } from './scanner';

export type ScanOutcome = { ok: true; report: ScanReport } | { ok: false; message: string };

/**
 * Public Base nodes. The visitor's browser reads them directly: they limit each IP address, and the shared addresses
 * of our host are always over that limit. A new node must also go in connect-src in public/_headers.
 */
export const BASE_NODES = ['https://mainnet.base.org', 'https://base-rpc.publicnode.com', 'https://1rpc.io/base'];

export async function requestScan(address: string, send: typeof fetch = fetch): Promise<ScanOutcome> {
  try {
    return { ok: true, report: await scanContract(withFailover(BASE_NODES.map((url) => createRpc(url, send))), address) };
  } catch (error) {
    if (error instanceof RpcUnavailable) return { ok: false, message: 'We could not read the Base network. Wait a minute and try again.' };
    throw error;
  }
}
