import { describe, expect, it, vi } from 'vitest';
import {
  GOOGLE_AUTH_URL,
  GOOGLE_TOKEN_URL,
  checkGoogleFlow,
  directGoogleHosts,
  exchangeGoogleCode,
  googleAuthorizeUrl,
  shouldUseDirectGoogle,
} from './google-oauth';

describe('googleAuthorizeUrl', () => {
  it('requests openid email profile with S256 PKCE and our redirect URI', () => {
    const url = new URL(
      googleAuthorizeUrl({
        clientId: 'cid.apps.googleusercontent.com',
        redirectUri: 'https://webuildnow.in/auth/google/callback',
        state: 'st',
        codeChallenge: 'ch',
      })
    );
    expect(`${url.origin}${url.pathname}`).toBe(GOOGLE_AUTH_URL);
    const p = url.searchParams;
    expect(p.get('client_id')).toBe('cid.apps.googleusercontent.com');
    expect(p.get('redirect_uri')).toBe('https://webuildnow.in/auth/google/callback');
    expect(p.get('response_type')).toBe('code');
    expect(p.get('scope')).toBe('openid email profile');
    expect(p.get('state')).toBe('st');
    expect(p.get('code_challenge')).toBe('ch');
    expect(p.get('code_challenge_method')).toBe('S256');
    // Regression guard for the whole change: Supabase must not appear anywhere.
    expect(url.toString()).not.toMatch(/supabase/);
  });
});

describe('direct vs hosted flow', () => {
  const hosts = directGoogleHosts('https://webuildnow.in', 'ossc.quilonix.in, ');

  it('allows the app host, extra hosts and localhost', () => {
    expect(hosts).toEqual(expect.arrayContaining(['webuildnow.in', 'ossc.quilonix.in', 'localhost', '127.0.0.1']));
  });

  it('needs both credentials and a registered host', () => {
    const base = { clientId: 'id', clientSecret: 'secret', allowedHosts: hosts };
    expect(shouldUseDirectGoogle({ ...base, host: 'webuildnow.in' })).toBe(true);
    expect(shouldUseDirectGoogle({ ...base, host: 'WebuildNow.in' })).toBe(true);
    // PR previews cannot be registered with Google (no wildcards).
    expect(shouldUseDirectGoogle({ ...base, host: 'pr-9-ossc-web.ossc.workers.dev' })).toBe(false);
    expect(shouldUseDirectGoogle({ ...base, clientSecret: '', host: 'webuildnow.in' })).toBe(false);
    expect(shouldUseDirectGoogle({ ...base, clientId: '', host: 'webuildnow.in' })).toBe(false);
  });
});

describe('checkGoogleFlow', () => {
  const flow = { state: 's1', verifier: 'v', next: '/apply', exp: 1000, redirectUri: 'https://x/cb' };

  it('accepts the matching state before expiry', () => {
    expect(checkGoogleFlow(flow, 's1', 999)).toBeNull();
  });

  it('refuses a missing cookie, an expired flow and a forged state', () => {
    expect(checkGoogleFlow(null, 's1', 0)).toBe('missing');
    expect(checkGoogleFlow(flow, 's1', 1001)).toBe('expired');
    expect(checkGoogleFlow(flow, 'other', 0)).toBe('state-mismatch');
    expect(checkGoogleFlow(flow, null, 0)).toBe('state-mismatch');
  });
});

describe('exchangeGoogleCode', () => {
  it('posts the code, verifier and redirect URI and returns the ID token', async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ id_token: 'idt', access_token: 'at' }), { status: 200 })
    );
    const out = await exchangeGoogleCode({
      code: 'c',
      verifier: 'v',
      redirectUri: 'https://webuildnow.in/auth/google/callback',
      clientId: 'id',
      clientSecret: 'sec',
      fetchImpl,
    });
    expect(out).toEqual({ idToken: 'idt', accessToken: 'at' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(GOOGLE_TOKEN_URL);
    const body = new URLSearchParams(String(init.body));
    expect(Object.fromEntries(body)).toEqual({
      code: 'c',
      code_verifier: 'v',
      redirect_uri: 'https://webuildnow.in/auth/google/callback',
      client_id: 'id',
      client_secret: 'sec',
      grant_type: 'authorization_code',
    });
  });

  it('throws without leaking the client secret when Google refuses', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }));
    const err = await exchangeGoogleCode({
      code: 'c',
      verifier: 'v',
      redirectUri: 'r',
      clientId: 'id',
      clientSecret: 'super-secret',
      fetchImpl,
    }).catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toMatch(/invalid_grant/);
    expect((err as Error).message).not.toMatch(/super-secret/);
  });
});
