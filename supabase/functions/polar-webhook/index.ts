import { Buffer } from 'node:buffer';
import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
import { Webhook } from 'npm:standardwebhooks@1.0.0';
import { handlePolarWebhook, type AdminClient } from './handler.ts';

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response> | Response): unknown;
};

Deno.serve((request) => {
  const webhookSecret = Deno.env.get('POLAR_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return Response.json({ ok: false, error: 'Polar webhook server configuration is incomplete.' }, { status: 500 });
  }

  // Polar signs with the Standard Webhooks scheme, using the secret text itself as the key.
  const webhook = new Webhook(Buffer.from(webhookSecret, 'utf-8').toString('base64'));
  return handlePolarWebhook(request, {
    verifySignature: (rawBody, headers) => {
      webhook.verify(rawBody, headers);
    },
    createAdminClient: () =>
      createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as AdminClient,
  });
});
