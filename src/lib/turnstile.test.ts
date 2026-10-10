import { describe, expect, it, vi } from 'vitest';
import { TURNSTILE_ACTION, TURNSTILE_VERIFY_URL, hostnameOf, verifyTurnstile } from './turnstile';

function siteverify(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

const base = {
  token: 'tok',
  secret: 'secret',
  remoteIp: '203.0.113.7',
  expectedHostnames: ['webuildnow.in'],
  nodeEnv: 'production',
};

describe('verifyTurnstile', () => {
  // Regression: send-otp accepted any request that passed same-origin and the
  // rate limits, so a script could make the club send email to arbitrary
  // addresses and burn their rate-limit buckets. No token now means no code.
  it('refuses a request without a token', async () => {
    const fetchImpl = siteverify({ success: true });
    for (const token of [undefined, '', '   ', 42, 'x'.repeat(2049)]) {
      const r = await verifyTurnstile({ ...base, token, fetchImpl });
      expect(r).toEqual({ ok: false, reason: 'missing-token', codes: [] });
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('fails closed in production when the secret is missing', async () => {
    const r = await verifyTurnstile({ ...base, secret: '', fetchImpl: siteverify({ success: true }) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('not-configured');
  });

  it('skips only in development when the secret is missing', async () => {
    const fetchImpl = siteverify({ success: true });
    const r = await verifyTurnstile({ ...base, secret: '', nodeEnv: 'development', fetchImpl });
    expect(r).toEqual({ ok: true, skipped: true });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('accepts a valid token for this host and action', async () => {
    const fetchImpl = siteverify({ success: true, hostname: 'webuildnow.in', action: TURNSTILE_ACTION });
    const r = await verifyTurnstile({ ...base, fetchImpl });
    expect(r).toEqual({ ok: true, skipped: false });

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TURNSTILE_VERIFY_URL);
    expect(JSON.parse(String(init.body))).toEqual({ secret: 'secret', response: 'tok', remoteip: '203.0.113.7' });
  });

  it('does not forward the "unknown" placeholder IP', async () => {
    const fetchImpl = siteverify({ success: true, hostname: 'webuildnow.in', action: TURNSTILE_ACTION });
    await verifyTurnstile({ ...base, remoteIp: 'unknown', fetchImpl });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).not.toHaveProperty('remoteip');
  });

  it('passes on Siteverify error codes when the token is rejected', async () => {
    const r = await verifyTurnstile({
      ...base,
      fetchImpl: siteverify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
    });
    expect(r).toEqual({ ok: false, reason: 'rejected', codes: ['timeout-or-duplicate'] });
  });

  it('refuses a token minted on another hostname or for another action', async () => {
    const otherHost = await verifyTurnstile({
      ...base,
      fetchImpl: siteverify({ success: true, hostname: 'evil.example', action: TURNSTILE_ACTION }),
    });
    expect(otherHost).toEqual({ ok: false, reason: 'rejected', codes: ['hostname-mismatch'] });

    const otherAction = await verifyTurnstile({
      ...base,
      fetchImpl: siteverify({ success: true, hostname: 'webuildnow.in', action: 'login' }),
    });
    expect(otherAction).toEqual({ ok: false, reason: 'rejected', codes: ['action-mismatch'] });
  });

  it('skips hostname and action checks outside production (dummy keys)', async () => {
    const r = await verifyTurnstile({
      ...base,
      nodeEnv: 'development',
      fetchImpl: siteverify({ success: true, hostname: 'example.com', action: 'test' }),
    });
    expect(r).toEqual({ ok: true, skipped: false });
  });

  it('fails closed when Siteverify is down or unreachable', async () => {
    const down = await verifyTurnstile({ ...base, fetchImpl: siteverify({}, 500) });
    expect(down).toEqual({ ok: false, reason: 'unavailable', codes: ['http-500'] });

    const unreachable = await verifyTurnstile({
      ...base,
      fetchImpl: vi.fn(async () => {
        throw new Error('connect ECONNREFUSED');
      }),
    });
    expect(unreachable).toEqual({ ok: false, reason: 'unavailable', codes: ['network-error'] });
  });
});

describe('hostnameOf', () => {
  it('extracts a lowercase hostname and tolerates junk', () => {
    expect(hostnameOf('https://WebuildNow.in/apply')).toBe('webuildnow.in');
    expect(hostnameOf('http://localhost:3000')).toBe('localhost');
    expect(hostnameOf('not a url')).toBe('');
    expect(hostnameOf(undefined)).toBe('');
  });
});
