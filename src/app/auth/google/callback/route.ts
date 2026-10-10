import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { safeRedirectPath } from '@/lib/redirect';
import { applyWrites, requestSession } from '@/lib/supabase/server';
import { safeEqual, unseal, withQuery } from '@/lib/session-crypto';
import {
  GOOGLE_FLOW_COOKIE,
  type GoogleFlowState,
  checkGoogleFlow,
  exchangeGoogleCode,
} from '@/lib/google-oauth';

const NO_STORE = 'no-store, max-age=0';

/**
 * Google redirects here (direct flow, see /auth/google). The code is exchanged
 * with Google, and the ID token is handed to Supabase server-side, which
 * creates or finds the user and returns a session for the sealed cookies.
 */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;

  let flow: GoogleFlowState | null = null;
  const sealed = req.cookies.get(GOOGLE_FLOW_COOKIE)?.value;
  if (sealed) {
    try {
      const raw = await unseal(sealed, env.sessionSecret, GOOGLE_FLOW_COOKIE);
      flow = raw ? (JSON.parse(raw) as GoogleFlowState) : null;
    } catch {
      flow = null;
    }
  }
  const next = safeRedirectPath(flow?.next || '/apply', '/apply');

  const finish = (path: string, writes?: Parameters<typeof applyWrites>[1]) => {
    const res = NextResponse.redirect(new URL(path, origin));
    res.headers.set('Cache-Control', NO_STORE);
    // Single use: the state and verifier must not survive this request.
    res.cookies.set(GOOGLE_FLOW_COOKIE, '', { path: '/', maxAge: 0 });
    if (writes) applyWrites(res, writes);
    return res;
  };

  if (req.nextUrl.searchParams.get('error')) {
    // Usually the user pressed Cancel on Google's screen.
    console.error('[google-callback] provider error:', req.nextUrl.searchParams.get('error'));
    return finish(withQuery(next, 'error', 'oauth'));
  }

  const problem = checkGoogleFlow(flow, req.nextUrl.searchParams.get('state'), Date.now(), safeEqual);
  const code = req.nextUrl.searchParams.get('code');
  if (problem || !flow || !code) {
    console.error('[google-callback] refused: %s', problem ?? 'no code');
    return finish(withQuery(next, 'error', 'exchange'));
  }

  try {
    const { idToken, accessToken } = await exchangeGoogleCode({
      code,
      verifier: flow.verifier,
      redirectUri: flow.redirectUri,
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    });

    const { supabase, writes } = requestSession(req);
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
      access_token: accessToken,
    });
    if (error || !data.session) {
      // Most likely cause: GOOGLE_CLIENT_ID is not in the Supabase Google
      // provider's Client IDs list, so Supabase rejects the token audience.
      console.error('[google-callback] Supabase refused the ID token:', error?.message ?? 'no session');
      return finish(withQuery(next, 'error', 'exchange'));
    }
    console.log('[google-callback] signed in user=%s', data.session.user.id);
    return finish(next, writes);
  } catch (err) {
    console.error('[google-callback] failed:', err instanceof Error ? err.message : err);
    return finish(withQuery(next, 'error', 'exchange'));
  }
}
