import type { NextFunction, Request, Response } from 'express';

/**
 * SECURITY HEADERS — one place, no new dependency.
 *
 * The app used to answer every request with `X-Powered-By: Express` and nothing
 * else: no MIME sniffing protection, no referrer policy, no policy for the
 * device APIs we never use, and no Content-Security-Policy at all.
 *
 * Two deliberate decisions:
 *
 * 1. **No framing headers.** This dashboard is embedded in an iframe by the
 *    hosting/preview environment, so `X-Frame-Options` / `frame-ancestors`
 *    would break the product to satisfy a checklist. Clickjacking is mitigated
 *    by the fact that no destructive action is single-click from outside; the
 *    trade-off is written down here instead of being silently ignored.
 *
 * 2. **CSP in production only.** Vite's dev server injects inline scripts and
 *    uses eval for HMR, so the same policy would break local development. In
 *    production `index.html` ships no inline script (the React DevTools patch
 *    that used to live there now runs from `src/initDevToolsHook.ts`), which is
 *    what makes `script-src 'self'` possible at all.
 */

export interface SecurityHeaderOptions {
  production?: boolean;
  /** Set only when the request is already HTTPS — HSTS over http is meaningless. */
  https?: boolean;
}

/** Pure header map so it can be unit-tested without booting Express. */
export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): Record<string, string> {
  const { production = false, https = false } = options;

  const headers: Record<string, string> = {
    // The browser must trust the declared Content-Type (no sniffing HTML out of
    // a JSON error, which is exactly how a proxy bug turns into XSS).
    'X-Content-Type-Options': 'nosniff',
    // Never leak a full URL (which may contain a symbol or an API key in a
    // query string) to third-party sites.
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // The app needs none of these; deny them so a compromised dependency cannot
    // silently start recording audio or reading location.
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), payment=(), usb=()',
    // Keep popups (Google sign-in for Gmail/Drive) working while still isolating
    // the window from unrelated cross-origin documents. `same-origin` would null
    // `window.opener` for the OAuth popup and break that flow.
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  };

  if (https) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }

  if (production) {
    headers['Content-Security-Policy'] = [
      "default-src 'self'",
      // No inline <script> ships in the production bundle (see module comment).
      "script-src 'self'",
      // React sets style attributes at runtime, so inline *styles* must stay.
      // index.html links the Plus Jakarta Sans / JetBrains Mono stylesheet.
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      // Market data comes from public REST hosts and Binance's websocket.
      "connect-src 'self' https: wss:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      // No `upgrade-insecure-requests`: the same build is served over plain http
      // in local/preview contexts, and the directive would rewrite the asset
      // URLs to https and break them. HSTS covers the real deployment instead.
    ].join('; ');
  }

  return headers;
}

/** Express middleware wrapper. */
export function securityHeaders(options: SecurityHeaderOptions = {}) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    Object.entries(buildSecurityHeaders(options)).forEach(([name, value]) => {
      res.setHeader(name, value);
    });
    next();
  };
}

/** True when the request reached us over TLS (directly or via a trusted proxy). */
export function requestIsHttps(req: Request): boolean {
  if (req.secure) return true;
  const forwarded = req.headers['x-forwarded-proto'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return typeof value === 'string' && value.split(',')[0].trim() === 'https';
}
