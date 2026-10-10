import { type NextRequest, NextResponse } from 'next/server';
import { refreshSessionCookies } from './lib/supabase/server';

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
  // Session and OAuth flow cookies are host-bound. If a flow starts on www.*
  // and finishes on apex (or vice versa), the callback cannot read them. Pin
  // www-aliases to canonical so every flow starts and ends on the same host.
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

  return refreshSessionCookies(request, (req) => NextResponse.next({ request: req }));
}

export const config = {
  // OAuth callbacks are excluded on purpose: they write their own session
  // cookies, and a refresh or redirect mid-flow would race them.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|auth/callback|auth/google/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
