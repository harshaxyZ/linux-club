/**
 * Google sign-in run by this app instead of Supabase's hosted OAuth.
 *
 * Supabase's hosted flow sends the browser to `<ref>.supabase.co/auth/v1/authorize`,
 * and Google's consent screen then says "continue to <ref>.supabase.co". Here the
 * Worker talks to Google (authorization code + PKCE) and hands the resulting ID
 * token to Supabase server-side (`signInWithIdToken`), so the browser only ever
 * sees this site and accounts.google.com.
 *
 * Endpoints from https://accounts.google.com/.well-known/openid-configuration.
 */

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_CALLBACK_PATH = '/auth/google/callback';
/** Sealed cookie carrying state + PKCE verifier between /auth/google and its callback. */
export const GOOGLE_FLOW_COOKIE = 'ossc_google';

/** What the start route seals into a short-lived cookie for the callback to check. */
export interface GoogleFlowState {
  state: string;
  verifier: string;
  next: string;
  /** Epoch ms; the flow cookie is refused after this. */
  exp: number;
  /** Exact redirect_uri sent to Google; the token request must repeat it. */
  redirectUri: string;
}

export function googleAuthorizeUrl({
  clientId,
  redirectUri,
  state,
  codeChallenge,
}: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

/**
 * Hosts on which Google sends users back to this app directly. Google does not
 * accept wildcard redirect URIs, so PR previews (`pr-<n>-ossc-web...`) cannot be
 * registered and keep using Supabase's hosted flow.
 */
export function directGoogleHosts(appUrl: string, extra: string): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1']);
  try {
    hosts.add(new URL(appUrl).hostname.toLowerCase());
  } catch {
    /* ignore */
  }
  for (const h of extra.split(',')) {
    const clean = h.trim().toLowerCase();
    if (clean) hosts.add(clean);
  }
  return [...hosts];
}

export function shouldUseDirectGoogle({
  clientId,
  clientSecret,
  host,
  allowedHosts,
}: {
  clientId: string;
  clientSecret: string;
  host: string;
  allowedHosts: string[];
}): boolean {
  return Boolean(clientId && clientSecret && allowedHosts.includes(host.toLowerCase()));
}

/** Checks the flow cookie against the callback's `state`. Returns an error code or null. */
export function checkGoogleFlow(
  flow: GoogleFlowState | null,
  state: string | null,
  now = Date.now(),
  equal: (a: string, b: string) => boolean = (a, b) => a === b
): 'missing' | 'expired' | 'state-mismatch' | null {
  if (!flow || !flow.state || !flow.verifier) return 'missing';
  if (now > flow.exp) return 'expired';
  if (!state || !equal(flow.state, state)) return 'state-mismatch';
  return null;
}

export async function exchangeGoogleCode({
  code,
  verifier,
  redirectUri,
  clientId,
  clientSecret,
  fetchImpl = fetch,
}: {
  code: string;
  verifier: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
}): Promise<{ idToken: string; accessToken: string | undefined }> {
  const res = await fetchImpl(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
    }).toString(),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    id_token?: string;
    access_token?: string;
    error?: string;
  };
  if (!res.ok || !data.id_token) {
    throw new Error(`Google token exchange failed (${res.status} ${data.error ?? 'no id_token'})`);
  }
  return { idToken: data.id_token, accessToken: data.access_token };
}
