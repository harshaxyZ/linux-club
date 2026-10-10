import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { safeRedirectPath } from '@/lib/redirect';
import { applyWrites, cookieOptions, requestSession } from '@/lib/supabase/server';
import { pkceChallenge, randomToken, seal, withQuery } from '@/lib/session-crypto';
import {
  GOOGLE_CALLBACK_PATH,
  GOOGLE_FLOW_COOKIE,
  type GoogleFlowState,
  directGoogleHosts,
  googleAuthorizeUrl,
  shouldUseDirectGoogle,
} from '@/lib/google-oauth';

const NO_STORE = 'no-store, max-age=0';
const FLOW_TTL_SECONDS = 10 * 60;

/**
 * Starts Google sign-in. The browser navigates here (a plain link), never to
 * Supabase.
 *
 * Direct flow (GOOGLE_CLIENT_ID/SECRET set and this host registered with
 * Google): redirect to accounts.google.com with PKCE; the callback hands the
 * ID token to Supabase server-side. Supabase's address never reaches the
 * browser.
 *
 * Fallback (PR previews, or Google credentials not configured yet): Supabase's
 * hosted flow, started on the server. The redirect hop and Google's consent
 * screen still show the Supabase project in that case.
 */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const next = safeRedirectPath(req.nextUrl.searchParams.get('next') || '/apply', '/apply');
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(withQuery(next, 'error', reason), origin));
    res.headers.set('Cache-Control', NO_STORE);
    return res;
  };

  try {
    const direct = shouldUseDirectGoogle({
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
      host: req.nextUrl.hostname,
      allowedHosts: directGoogleHosts(env.appUrl, env.googleRedirectHosts),
    });

    if (direct) {
      const redirectUri = `${origin}${GOOGLE_CALLBACK_PATH}`;
      const flow: GoogleFlowState = {
        state: randomToken(),
        verifier: randomToken(48),
        next,
        exp: Date.now() + FLOW_TTL_SECONDS * 1000,
        redirectUri,
      };
      const url = googleAuthorizeUrl({
        clientId: env.googleClientId,
        redirectUri,
        state: flow.state,
        codeChallenge: await pkceChallenge(flow.verifier),
      });
      const res = NextResponse.redirect(url);
      res.headers.set('Cache-Control', NO_STORE);
      res.cookies.set(
        GOOGLE_FLOW_COOKIE,
        await seal(JSON.stringify(flow), env.sessionSecret, GOOGLE_FLOW_COOKIE),
        cookieOptions(FLOW_TTL_SECONDS)
      );
      return res;
    }

    // Fallback: auth-js stores the PKCE verifier through the sealed cookie
    // storage, and /auth/callback exchanges the code on the server.
    const { supabase, writes } = requestSession(req);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
        skipBrowserRedirect: true,
      },
    });
    if (error || !data.url) {
      console.error('[google] hosted flow could not start:', error?.message ?? 'no url');
      return fail('oauth');
    }
    const res = NextResponse.redirect(data.url);
    res.headers.set('Cache-Control', NO_STORE);
    applyWrites(res, writes);
    return res;
  } catch (err) {
    console.error('[google] start failed:', err instanceof Error ? err.message : err);
    return fail('config');
  }
}
