import { afterEach, describe, expect, it, vi } from 'vitest';
import { FORMS, onRequestPost } from '../../functions/api/form';
import { ACCOUNTS_OPEN } from '../../src/config/site.js';
import { sendForm } from '../../src/lib/forms';
import { DOC_PAGES } from '../../src/modules/docs/content';

const fields = { name: 'Sam', email: 'sam@example.test', service: 'Build', details: 'A & B = 100% <b>bold</b>\nline two', website: '' };
const secrets = { TELEGRAM_BOT_TOKEN: 'test-token', TELEGRAM_CHAT_ID: '42' };
let visitor = 0;

function post(body: unknown, { env = secrets, headers = {} }: { env?: object; headers?: Record<string, string> } = {}) {
  visitor += 1;
  const request = new Request('https://site.test/api/form', { method: 'POST', headers: { Origin: 'https://site.test', 'CF-Connecting-IP': `10.0.0.${visitor}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return onRequestPost({ request, env });
}

function mockTelegram(status = 200) {
  const send = vi.fn(async (_url: string, _options: RequestInit) => new Response('{}', { status }));
  vi.stubGlobal('fetch', send);
  return send;
}

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('form handler', () => {
  it('sends a request to Telegram as plain text', async () => {
    const send = mockTelegram();
    expect((await post({ form: 'project-request', ...fields })).status).toBe(200);
    const [url, options] = send.mock.calls[0];
    expect(url).toBe('https://api.telegram.org/bottest-token/sendMessage');
    const message = JSON.parse(options.body as string);
    expect(message.chat_id).toBe('42');
    expect(message.parse_mode).toBeUndefined();
    expect(message.text).toBe(`New project request\n\nName: Sam\n\nEmail: sam@example.test\n\nService: Build\n\nDetails: ${fields.details}`);
  });

  it('refuses other websites, bad input and unknown forms', async () => {
    const send = mockTelegram();
    expect((await post({ form: 'project-request', ...fields }, { headers: { Origin: 'https://evil.test' } })).status).toBe(403);
    for (const body of ['{', '[]', 'null', { form: 'constructor' }, { form: 'nope', ...fields }, { form: 'project-request', ...fields, email: 'no' }, { form: 'project-request', ...fields, name: ' ' }, { form: 'project-request', ...fields, details: 'x'.repeat(3001) }, { form: 'project-request', ...fields, details: { a: 1 } }]) {
      expect((await post(body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('ignores a program that fills in the hidden field', async () => {
    const send = mockTelegram();
    expect((await post({ form: 'project-request', ...fields, website: 'spam' })).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not report success when the message is not delivered, and never logs the token', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await post({ form: 'project-request', ...fields }, { env: {} })).status).toBe(503);
    mockTelegram(401);
    expect((await post({ form: 'project-request', ...fields })).status).toBe(502);
    vi.stubGlobal('fetch', async (url: string) => { throw new Error(url); });
    expect((await post({ form: 'project-request', ...fields })).status).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toContain('test-token');
  });

  it('slows down one visitor, and counts crash reports apart', async () => {
    mockTelegram();
    const headers = { 'CF-Connecting-IP': '192.0.2.1' };
    const codes = [];
    for (let count = 0; count < 6; count += 1) codes.push((await post({ form: 'site-error', message: 'x' }, { headers })).status);
    expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
    expect((await post({ form: 'project-request', ...fields }, { headers })).status).toBe(200);
  });

  it('keeps every form below the Telegram limit', () => {
    for (const form of Object.values(FORMS)) expect(Object.values(form).reduce((total, field) => total + field.max + 20, 60)).toBeLessThan(4096);
  });
});

describe('form in the browser', () => {
  it('sends the fields that the handler accepts', async () => {
    const send = vi.fn(async (_url: string, _options: RequestInit) => new Response('{"result":"sent"}'));
    await sendForm('project-request', fields, send as unknown as typeof fetch);
    expect(send.mock.calls[0][0]).toBe('/api/form');
    const { form, website, ...sent } = JSON.parse(send.mock.calls[0][1].body as string);
    expect([form, website]).toEqual(['project-request', '']);
    expect(Object.keys(sent).sort()).toEqual(Object.keys(FORMS['project-request']).sort());
  });

  it('reports a failure when the form is refused, or when the host answers with a page', async () => {
    for (const response of [new Response('{}', { status: 502 }), new Response('<!doctype html>', { status: 200 })]) {
      await expect(sendForm('project-request', fields, (async () => response) as typeof fetch)).rejects.toThrow('not delivered');
    }
  });
});

describe('closed client accounts', () => {
  it.skipIf(ACCOUNTS_OPEN)('does not tell clients to log in or use the workspace', () => {
    expect(JSON.stringify(DOC_PAGES)).not.toMatch(/log in|dashboard|workspace|Polar|Netlify|create an account/i);
  });
});
