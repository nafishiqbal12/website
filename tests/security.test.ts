import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getRouteFromPath } from '../src/routes/routeConfig';

describe('site security settings', () => {
  const config = fs.readFileSync('netlify.toml', 'utf8');
  it('sends strict headers', () => {
    const policy = config.match(/Content-Security-Policy = "([^"]+)"/)![1];
    expect(policy).toContain("script-src 'self';");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy.split('style-src')[0]).not.toContain('unsafe');
    for (const header of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) expect(config).toContain(header);
  });
  it('sends real addresses to files and does not turn unknown ones into the home page', () => {
    expect(fs.existsSync('public/_redirects')).toBe(false);
    expect(config).not.toMatch(/from = "\/\*"\n\s+to = "\/index.html"/);
    for (const path of ['/login', '/dashboard', '/projects/*']) expect(config).toContain(`from = "${path}"`);
  });
  it('does not import server payment code into the browser', () => {
    expect(fs.readFileSync('src/lib/payments/service.ts', 'utf8')).not.toContain("from './stripe");
  });
  it('shows a not-found page for unknown addresses', () => {
    expect(getRouteFromPath('/nope').page).toBe('not-found');
  });
});
