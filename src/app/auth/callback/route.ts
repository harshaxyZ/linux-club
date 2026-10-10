import { NextResponse, type NextRequest } from 'next/server';
import { safeRedirectPath } from '@/lib/redirect';
import { applyWrites, requestSession } from '@/lib/supabase/server';
import { withQuery } from '@/lib/session-crypto';

/**
 * Callback for the fallback Google flow (Supabase's hosted OAuth, started by
 * /auth/google on hosts that are not registered with Google directly, such as
 * PR previews). The code is exchanged exactly once, here, on the server; the
 * PKCE verifier comes from the sealed cookie storage, and the session goes back
 * into sealed httpOnly cookies.
 *
 * Kept from the old client-side page's lessons: auth-js deletes the verifier on
 * the first exchange attempt, so there is no retry, and provider messages stay
 * in the server log rather than the URL.
 */

// Never let a CDN or browser reuse a redirect that carries session cookies.
const NO_STORE = 'no-store, max-age=0';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get('code');
  // Same-site paths only. See safeRedirectPath: `/\evil.example` used to slip
  // past a plain prefix check and redirect off-site.
  const next = safeRedirectPath(req.nextUrl.searchParams.get('next') || '/apply', '/apply');

  const redirect = (path: string, writes?: Parameters<typeof applyWrites>[1]) => {
    const res = NextResponse.redirect(new URL(path, origin));
    res.headers.set('Cache-Control', NO_STORE);
    if (writes) applyWrites(res, writes);
    return res;
  };

  const providerError =
    req.nextUrl.searchParams.get('error_description') || req.nextUrl.searchParams.get('error');
  if (providerError) {
    console.error('[oauth-callback] provider returned an error:', providerError);
    return redirect(withQuery(next, 'error', 'oauth'));
  }
  if (!code) {
    console.error('[oauth-callback] no code on the callback URL (host=%s)', req.headers.get('host'));
    return redirect(withQuery(next, 'error', 'oauth'));
  }

  try {
    const { supabase, writes } = requestSession(req);
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.session) {
      console.error('[oauth-callback] exchange failed: %s (code=%s)', error?.message ?? 'no session', error?.code);
      // Writes include the verifier deletion, so pass them on either way.
      return redirect(withQuery(next, 'error', 'exchange'), writes);
    }
    console.log('[oauth-callback] signed in user=%s', data.session.user.id);
    return redirect(next, writes);
  } catch (err) {
    console.error('[oauth-callback] failed:', err instanceof Error ? err.message : err);
    return redirect(withQuery(next, 'error', 'config'));
  }
}
