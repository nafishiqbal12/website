import { describe, expect, it, vi } from 'vitest';
import { Webhook } from 'standardwebhooks';
import { handlePolarWebhook, type AdminClient } from '../../supabase/functions/polar-webhook/handler.ts';

const webhook = new Webhook(Buffer.from('test-secret', 'utf-8').toString('base64'));
const order = {
  id: 'order_1', checkout_id: 'checkout_1', net_amount: 10_000, tax_amount: 2_000, total_amount: 12_000, currency: 'usd',
  metadata: { payment_attempt_id: 'attempt_1', payment_obligation_id: 'obligation_1', organization_id: 'org_1', project_id: 'project_1' },
};

function signed(body: unknown, tamper = false) {
  const raw = JSON.stringify(body);
  const now = new Date();
  return new Request('http://x', {
    method: 'POST',
    body: tamper ? raw.replace('10000', '1') : raw,
    headers: { 'webhook-id': 'msg_1', 'webhook-timestamp': String(Math.floor(now.getTime() / 1000)), 'webhook-signature': webhook.sign('msg_1', now, raw) },
  });
}

function run(request: Request, rpcError?: string, obligationAmount = 10_000) {
  const rows: Record<string, Record<string, unknown>> = {
    payment_attempts: { id: 'attempt_1', payment_obligation_id: 'obligation_1' },
    payment_obligations: { id: 'obligation_1', organization_id: 'org_1', project_id: 'project_1', amount_minor: obligationAmount, currency: 'USD' },
  };
  const rpc = vi.fn(async () => (rpcError ? { data: null, error: { message: rpcError } } : { data: { id: 'settlement_1' }, error: null }));
  const client: AdminClient = {
    from: (table) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: rows[table], error: null }) }) }) }),
    rpc,
  };
  const response = handlePolarWebhook(request, {
    verifySignature: (body, headers) => { webhook.verify(body, headers); },
    createAdminClient: () => client,
  });
  return { response, rpc };
}

describe('Polar webhook', () => {
  it('records a correctly signed paid order, without the sales tax', async () => {
    const { response, rpc } = run(signed({ type: 'order.paid', data: order }));
    expect(await (await response).json()).toMatchObject({ status: 'settlement_recorded', settlementId: 'settlement_1' });
    expect(rpc).toHaveBeenCalledWith('create_payment_settlement', expect.objectContaining({ p_amount_minor: 10_000, p_currency: 'USD', p_provider_event_id: 'order_1' }));
  });
  it('rejects a changed body and an unsigned request', async () => {
    const tampered = run(signed({ type: 'order.paid', data: order }, true));
    expect((await tampered.response).status).toBe(400);
    expect(tampered.rpc).not.toHaveBeenCalled();
    expect((await run(new Request('http://x', { method: 'POST', body: '{}' })).response).status).toBe(400);
  });
  it('rejects an amount that does not match', async () => {
    const { response, rpc } = run(signed({ type: 'order.paid', data: order }), undefined, 50_000);
    expect((await response).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('accepts a replay without a second settlement and ignores other events', async () => {
    const replay = await run(signed({ type: 'order.paid', data: order }), 'event already used').response;
    expect(await replay.json()).toMatchObject({ status: 'idempotent_noop' });
    const other = await run(signed({ type: 'subscription.active', data: {} })).response;
    expect(await other.json()).toMatchObject({ status: 'unsupported_event_ignored' });
  });
});
