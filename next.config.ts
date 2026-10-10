import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';

/**
 * The project's own Supabase origin, so CSP does not have to trust every
 * *.supabase.co. Invisible characters are stripped first: a UTF-8 BOM in the
 * hosting provider's env editor made `new URL()` throw here, which silently
 * downgraded this to the wildcard (and broke the client bundle at the same time).
 * Kept inline rather than imported so the config has no src/ dependency.
 */
function supabaseOrigin(): string {
  try {
    const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
      .replace(/[\uFEFF\u200B\u200C\u200D\u2060\u00A0]/g, '')
      .trim()
      .replace(/^["']|["']$/g, '');
    if (raw) return new URL(raw).origin;
  } catch {
    /* fall through to the wildcard below */
  }
  return 'https://*.supabase.co';
}

function contentSecurityPolicy(): string {
  const supabase = supabaseOrigin();
  const supabaseWs = supabase.replace(/^https:/, 'wss:');

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // 'unsafe-inline' is still required: Next.js injects inline bootstrap and
    // flight-data scripts, and app/layout.tsx has an inline theme script that
    // must run before first paint. Nonces would need per-request rendering.
    // challenges.cloudflare.com: the Turnstile widget on the email sign-in form
    // (src/components/auth/TurnstileWidget.tsx). It needs script-src and
    // frame-src; nothing else from that origin is allowed.
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      TURNSTILE_ORIGIN,
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'connect-src': [
      "'self'",
      supabase,
      supabaseWs,
      'https://fonts.googleapis.com',
      'https://fonts.gstatic.com',
      ...(isDev ? ['ws:', 'http://localhost:*'] : []),
    ],
    'frame-src': [TURNSTILE_ORIGIN],
    'frame-ancestors': ["'none'"],
    'form-action': ["'self'"],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
    'manifest-src': ["'self'"],
    'worker-src': ["'self'", 'blob:'],
  };

  const policy = Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(' ')}`)
    .join('; ');

  return isDev ? policy : `${policy}; upgrade-insecure-requests`;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value:
              'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), accelerometer=(), gyroscope=(), display-capture=()',
          },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'Origin-Agent-Cluster', value: '?1' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        // Belt and braces for the PII endpoints; each handler also sets it.
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        // The reviewer console and the applicant's own record should never be
        // indexed. robots.txt is advisory, this header is not.
        source: '/:path(admin|account|auth)/:rest*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
      {
        source: '/:path(admin|account)',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
    ];
  },
};

export default nextConfig;

// Gives `next dev` access to the Cloudflare bindings declared in wrangler.jsonc
// (IMAGES, ASSETS). No effect on production builds.
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
initOpenNextCloudflareForDev();
