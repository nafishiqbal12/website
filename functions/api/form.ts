// Runs on Cloudflare at /api/form. It checks a website form and sends it to our Telegram chat.
// Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID as secrets in the Cloudflare dashboard. Never put them in this repository.

type Env = { TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string };

/** The longest text we accept for each field. Together they stay below Telegram's limit of 4,096 characters. */
export const FORMS: Record<string, Record<string, { max: number; required?: boolean }>> = {
  'project-request': { name: { max: 100, required: true }, email: { max: 200, required: true }, service: { max: 60 }, details: { max: 3000, required: true } },
  'site-error': { message: { max: 500, required: true }, page: { max: 300 }, browser: { max: 200 } },
};

const TITLES: Record<string, string> = { 'project-request': 'New project request', 'site-error': 'A page crashed' };
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

/** A simple brake for one visitor. Each Cloudflare server counts for itself, so this slows abuse but does not stop all of it. */
function tooMany(key: string, now: number) {
  if (recent.size > 5000) recent.clear();
  const times = (recent.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) return true;
  recent.set(key, [...times, now]);
  return false;
}

const reply = (status: number, result: string) => new Response(JSON.stringify({ result }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  // Other websites cannot send this form from a visitor's browser.
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, 'wrong origin');

  let input: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 20_000) return reply(413, 'too long');
    const body: unknown = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, 'not a form');
    input = body as Record<string, unknown>;
  } catch {
    return reply(400, 'not a form');
  }

  const name = String(input.form);
  const fields = Object.keys(FORMS).includes(name) ? FORMS[name] : undefined;
  if (!fields) return reply(400, 'unknown form');
  // People never see the "website" field. A program that fills it in gets a normal answer, and we ignore it.
  if (input.website) return reply(200, 'sent');

  const lines = [TITLES[name]];
  for (const [field, rule] of Object.entries(fields)) {
    const value = typeof input[field] === 'string' ? (input[field] as string).trim() : '';
    if (rule.required && !value) return reply(400, `${field} is missing`);
    if (value.length > rule.max) return reply(400, `${field} is too long`);
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return reply(400, 'email is not valid');
    if (value) lines.push(`${field[0].toUpperCase()}${field.slice(1)}: ${value}`);
  }

  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    console.error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.');
    return reply(503, 'not ready');
  }
  if (tooMany(`${name} ${request.headers.get('CF-Connecting-IP') ?? ''}`, Date.now())) return reply(429, 'too many');

  try {
    // No parse_mode: the text of a visitor is never read as formatting.
    const sent = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: lines.join('\n\n'), link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (sent.ok) return reply(200, 'sent');
    console.error(`Telegram refused the message (${sent.status}).`);
  } catch {
    // The error can contain the address with the token, so it is not logged.
    console.error('Telegram did not answer.');
  }
  return reply(502, 'not delivered');
}
