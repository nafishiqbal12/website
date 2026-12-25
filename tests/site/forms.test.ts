import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { ACCOUNTS_OPEN } from '../../src/config/site.js';
import { sendForm } from '../../src/lib/forms';
import { DOC_PAGES } from '../../src/modules/docs/content';

const request = { name: 'Sam', email: 'sam@example.test', service: 'Build', details: 'A & B = 100%\nline two', website: '' };
const declared = fs.readFileSync('public/request.html', 'utf8');
const fieldsOf = (name: string) => [...declared.split(`<form name="${name}"`)[1].split('</form>')[0].matchAll(/<(?:input|textarea) name="([^"]+)"/g)].map(([, field]) => field);

describe('request form', () => {
  it('sends each field, and the form name, without loss', async () => {
    const send = vi.fn(async () => new Response('ok'));
    await sendForm('project-request', request, send as unknown as typeof fetch);
    const [url, options] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/request.html');
    expect(Object.fromEntries(new URLSearchParams(options.body as string))).toEqual({ 'form-name': 'project-request', ...request });
  });

  it('reports a refused form, so the visitor does not think it arrived', async () => {
    await expect(sendForm('project-request', request, (async () => new Response('', { status: 404 })) as typeof fetch)).rejects.toThrow('404');
  });

  it('declares every field that the website sends', () => {
    expect(fieldsOf('project-request').sort()).toEqual(Object.keys(request).sort());
    expect(fieldsOf('site-error')).toEqual(expect.arrayContaining(['message', 'page', 'browser']));
  });
});

describe('closed client accounts', () => {
  it.skipIf(ACCOUNTS_OPEN)('does not tell clients to log in or use the workspace', () => {
    expect(JSON.stringify(DOC_PAGES)).not.toMatch(/log in|dashboard|workspace|Polar|create an account/i);
  });
});
