// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { handleCloudflareApiRequest } from '../cloudflare/apiHandler';

/**
 * The edge handler (Cloudflare Pages/Workers) is a second implementation of the
 * same /api surface. These tests pin the parts that must never drift from the
 * Express build: security headers, honest answers for disk-backed routes, and
 * JSON-only error bodies.
 */

const call = (path: string) =>
  handleCloudflareApiRequest(new Request(`https://app.example.com${path}`), {});

describe('edge handler parity', () => {
  it('answers health with JSON and security headers', async () => {
    const res = await call('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('content-security-policy')).toContain("script-src 'self'");
  });

  it('keeps OAuth popups working on the edge too', async () => {
    const res = await call('/api/health');
    expect(res.headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
  });

  it('never leaks the framework header', async () => {
    const res = await call('/api/health');
    expect(res.headers.get('x-powered-by')).toBeNull();
  });

  it('names disk-backed routes instead of a bare 404', async () => {
    for (const path of [
      '/api/archive/daily/run',
      '/api/archive/daily/export.csv',
      '/api/archive/historical-cache/rotate',
      '/api/archive/historical-cache/BTCUSDT',
    ]) {
      const res = await call(path);
      expect(res.status).toBe(501);
      const body = (await res.json()) as { error: string; kind: string; message: string };
      expect(body.error).toBe('unsupported_on_edge');
      expect(body.kind).toBe('EDGE_NO_STORAGE');
      expect(body.message.length).toBeGreaterThan(10);
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    }
  });

  it('unknown API paths stay JSON (never HTML)', async () => {
    const res = await call('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(await res.json()).toEqual({ error: 'Not found' });
  });

  it('does not let a traversal path reach Yahoo (SSRF guard)', async () => {
    // `new URL()` collapses ../, so the request never even matches the proxy;
    // the encoded form reaches the guard and is rejected there.
    for (const path of [
      '/api/yahoo/../../etc/passwd',
      '/api/yahoo/%2e%2e%2f%2e%2e%2fetc%2fpasswd',
      '/api/yahoo/https://evil.example.com/x',
    ]) {
      const res = await call(path);
      expect([400, 404]).toContain(res.status);
      expect(res.headers.get('content-type')).toContain('application/json');
    }
  });
});
