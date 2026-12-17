// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { buildSecurityHeaders, requestIsHttps } from '../server/securityHeaders';
import type { Request } from 'express';

describe('security headers', () => {
  it('always sends the baseline protections', () => {
    const headers = buildSecurityHeaders();
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toContain('geolocation=()');
    expect(headers['Permissions-Policy']).toContain('camera=()');
  });

  it('keeps OAuth popups alive (COOP must allow popups)', () => {
    expect(buildSecurityHeaders()['Cross-Origin-Opener-Policy']).toBe('same-origin-allow-popups');
  });

  it('never sets a framing header — the dashboard is embedded by the host', () => {
    const headers = buildSecurityHeaders({ production: true, https: true });
    expect(headers['X-Frame-Options']).toBeUndefined();
    expect(headers['Content-Security-Policy'] ?? '').not.toContain('frame-ancestors');
  });

  it('only sends CSP in production (Vite dev needs inline scripts)', () => {
    expect(buildSecurityHeaders({ production: false })['Content-Security-Policy']).toBeUndefined();
  });

  it('ships a CSP that forbids inline script but allows inline styles and market feeds', () => {
    const csp = buildSecurityHeaders({ production: true })['Content-Security-Policy'];
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"); // React style props + webfont CSS
    expect(csp).toContain("font-src 'self' data: https://fonts.gstatic.com"); // webfont files
    expect(csp).toContain("connect-src 'self' https: wss:"); // REST + Binance socket
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain('upgrade-insecure-requests'); // http previews must work
  });

  it('sends HSTS only when the request really arrived over TLS', () => {
    expect(buildSecurityHeaders({ https: false })['Strict-Transport-Security']).toBeUndefined();
    expect(buildSecurityHeaders({ https: true })['Strict-Transport-Security']).toContain('max-age=31536000');
  });

  it('detects https behind a trusted proxy', () => {
    const req = (secure: boolean, proto?: string) =>
      ({ secure, headers: proto ? { 'x-forwarded-proto': proto } : {} }) as unknown as Request;
    expect(requestIsHttps(req(true))).toBe(true);
    expect(requestIsHttps(req(false, 'https'))).toBe(true);
    expect(requestIsHttps(req(false, 'https, http'))).toBe(true);
    expect(requestIsHttps(req(false, 'http'))).toBe(false);
    expect(requestIsHttps(req(false))).toBe(false);
  });
});

describe('index.html ships no inline script (what makes the CSP possible)', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync('index.html', 'utf8');

  it('has no bare <script> tag', () => {
    expect(html).not.toMatch(/<script>/);
  });

  it('only loads the module entry from /src/main.tsx', () => {
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
  });
});
