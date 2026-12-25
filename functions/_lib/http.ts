/** Other websites cannot call our API from a visitor's browser. */
export const isSameOrigin = (request: Request) => request.headers.get('Origin') === new URL(request.url).origin;

/**
 * A simple brake: `perVisitor` calls for one visitor and `total` calls for everyone in each time window.
 * Each Cloudflare server counts for itself, so this slows abuse but does not stop all of it.
 */
export function createLimit({ perVisitor, total, windowMs }: { perVisitor: number; total: number; windowMs: number }) {
  let windowStart = 0;
  let all = 0;
  let counts = new Map<string, number>();
  return function allow(key: string, now = Date.now()) {
    if (now - windowStart >= windowMs) {
      windowStart = now;
      all = 0;
      counts = new Map();
    }
    const count = counts.get(key) ?? 0;
    if (count >= perVisitor || all >= total) return false;
    counts.set(key, count + 1);
    all += 1;
    return true;
  };
}

export const visitor = (request: Request) => request.headers.get('CF-Connecting-IP') ?? 'unknown';
