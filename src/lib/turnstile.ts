/**
 * Cloudflare Turnstile server-side validation for /api/auth/send-otp.
 *
 * send-otp is the one public endpoint that makes the club send email, so it is
 * the cheapest thing for a script to abuse: every accepted request costs a
 * provider send and can burn the per-email rate-limit bucket of someone else's
 * address. The widget alone proves nothing (tokens can be forged by posting any
 * string), so every token is checked against Siteverify here.
 *
 * Fails closed in production: a missing secret or an unreachable Siteverify
 * refuses the request instead of waving it through. Google sign-in does not go
 * through this endpoint, so applicants still have a way in during an outage.
 *
 * Docs: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Sent by the widget and checked on the server, so a token minted for another form is refused. */
export const TURNSTILE_ACTION = 'send-otp';

/** Siteverify refuses anything longer, so there is no point forwarding it. */
const MAX_TOKEN_LENGTH = 2048;

export type TurnstileFailure = 'missing-token' | 'not-configured' | 'rejected' | 'unavailable';

export type TurnstileResult =
  | { ok: true; skipped: boolean }
  | { ok: false; reason: TurnstileFailure; codes: string[] };

interface SiteverifyResponse {
  success?: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
}

export interface VerifyTurnstileArgs {
  token: unknown;
  secret: string;
  remoteIp?: string;
  /** Hostnames the widget may legitimately run on (the request host, the canonical app host). */
  expectedHostnames: string[];
  expectedAction?: string;
  nodeEnv: string | undefined;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function verifyTurnstile({
  token,
  secret,
  remoteIp,
  expectedHostnames,
  expectedAction = TURNSTILE_ACTION,
  nodeEnv,
  fetchImpl = fetch,
  timeoutMs = 8000,
}: VerifyTurnstileArgs): Promise<TurnstileResult> {
  const production = nodeEnv === 'production';

  if (!secret) {
    // Local `next dev` without keys keeps working; a deployment never does.
    return production
      ? { ok: false, reason: 'not-configured', codes: [] }
      : { ok: true, skipped: true };
  }

  if (typeof token !== 'string' || !token.trim() || token.length > MAX_TOKEN_LENGTH) {
    return { ok: false, reason: 'missing-token', codes: [] };
  }

  let data: SiteverifyResponse;
  try {
    const body: Record<string, string> = { secret, response: token };
    // getClientIp returns 'unknown' when no header is present; Siteverify only
    // wants a real address.
    if (remoteIp && remoteIp !== 'unknown') body.remoteip = remoteIp;
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return { ok: false, reason: 'unavailable', codes: [`http-${res.status}`] };
    data = (await res.json()) as SiteverifyResponse;
  } catch {
    return { ok: false, reason: 'unavailable', codes: ['network-error'] };
  }

  if (data.success !== true) {
    return { ok: false, reason: 'rejected', codes: data['error-codes'] ?? [] };
  }

  // A valid token for this site key can still come from a page that is not
  // ours (the key is public). Hostname and action pin it to this form. Dummy
  // test keys report placeholder values, so the checks only run in production.
  if (production) {
    const allowed = expectedHostnames.map((h) => h.toLowerCase()).filter(Boolean);
    const hostname = String(data.hostname ?? '').toLowerCase();
    if (allowed.length > 0 && !allowed.includes(hostname)) {
      return { ok: false, reason: 'rejected', codes: ['hostname-mismatch'] };
    }
    if (expectedAction && data.action !== expectedAction) {
      return { ok: false, reason: 'rejected', codes: ['action-mismatch'] };
    }
  }

  return { ok: true, skipped: false };
}

/** Hostname of a URL, or '' when it does not parse. */
export function hostnameOf(url: string | undefined | null): string {
  try {
    return url ? new URL(url).hostname.toLowerCase() : '';
  } catch {
    return '';
  }
}
