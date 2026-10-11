import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from './lib/supabase/session';

function canonicalHost(): string | null {
  try {
    const raw = process.env.NEXT_PUBLIC_APP_URL;
    if (!raw) return null;
    return new URL(raw).host.toLowerCase();
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  // PKCE verifier cookies are host-bound. If the flow starts on www.* and
  // finishes on apex (or vice versa), the callback can't read the verifier
  // and OAuth dies with "code verifier not found". Pin www-aliases to canonical
  // so every flow starts and ends on the same host.
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  const canonical = canonicalHost();
  if (
    canonical &&
    host &&
    host !== canonical &&
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    (host === `www.${canonical}` || canonical === `www.${host}`)
  ) {
    const url = request.nextUrl.clone();
    url.host = canonical;
    return NextResponse.redirect(url, 308);
  }

  return await updateSession(request);
}

export const config = {
  // The middleware exists only to refresh the Supabase session cookie for page
  // navigations (Server Components read it to render). Everything that does not
  // need that refresh is excluded so the per-request supabase.auth.getUser()
  // network round-trip and @supabase/ssr client allocation do not run on it:
  //   - api/*       : each route builds its own request-scoped Supabase client
  //                   (src/lib/supabase/server.ts) and refreshes the token
  //                   itself via getUser(); running it here too is redundant
  //                   work on the hottest paths and adds to isolate memory
  //                   pressure under load (the 1102 cause).
  //   - auth/callback: writes its own session cookies after the PKCE exchange;
  //                   a redirect mid-flow would strand the verifier cookie on
  //                   the other host.
  //   - robots/sitemap/icons/static assets: no session, no cookies.
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icon.svg|icon.png|apple-icon.png|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
