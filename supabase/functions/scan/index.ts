import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
import { parseAllowedOrigins, withCors } from '../_shared/cors.ts';
import { createRpc, withFailover } from '../_shared/scanner.ts';
import { createScanHandler } from './handler.ts';

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response> | Response): unknown;
};

const rpcUrls = [Deno.env.get('BASE_RPC_URL'), Deno.env.get('BASE_RPC_FALLBACK_URL')].filter((url): url is string => Boolean(url));
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const allowedOrigins = parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS'));

const handler = createScanHandler(
  {
    rpc: withFailover(rpcUrls.map((url) => createRpc(url))),
    async consumeQuota(key) {
      if (!supabaseUrl || !serviceRoleKey) throw new Error('Scanner configuration is incomplete.');
      const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await admin.rpc('consume_scan_quota', { p_client_key: key });
      if (error) throw new Error('Scan quota check failed.');
      return data === true;
    },
  },
  serviceRoleKey ?? '',
);

Deno.serve((request) => withCors(request, allowedOrigins, handler));
