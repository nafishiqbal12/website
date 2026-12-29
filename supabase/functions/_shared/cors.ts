// Browser-callable functions must answer the CORS preflight and echo an allowed origin.
const DEFAULT_ORIGINS = ['https://controlkept.com', 'https://blockwavelab.pages.dev', 'http://localhost:5173'];

export function parseAllowedOrigins(value: string | undefined): string[] {
  const origins = (value ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);
  return origins.length > 0 ? origins : DEFAULT_ORIGINS;
}

function corsHeaders(request: Request, allowedOrigins: string[]): Record<string, string> {
  const origin = request.headers.get('origin');
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'authorization, x-client-info, apikey, content-type';
  }
  return headers;
}

export async function withCors(
  request: Request,
  allowedOrigins: string[],
  handler: (request: Request) => Promise<Response>,
): Promise<Response> {
  const headers = corsHeaders(request, allowedOrigins);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

  const response = await handler(request);
  const merged = new Headers(response.headers);
  for (const [name, value] of Object.entries(headers)) merged.set(name, value);
  return new Response(response.body, { status: response.status, headers: merged });
}
