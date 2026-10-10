import { NextRequest, NextResponse } from 'next/server';
import { routeSession } from '@/lib/supabase/server';
import { crossOriginDenied, isSameOrigin } from '@/lib/request';
import { AUTH_STORAGE_KEY, MAX_CHUNKS, cookieBaseFor } from '@/lib/session-crypto';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;

/**
 * Ends the session. Same-origin only, so another site cannot sign a visitor out.
 * Cookies are cleared even if Supabase is unreachable: the browser should never
 * be left signed in because the revoke call failed.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return crossOriginDenied();

  try {
    const supabase = await routeSession();
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Supabase signOut failed, clearing cookies anyway:', error.message);
  } catch (err) {
    console.error('signout error, clearing cookies anyway:', err instanceof Error ? err.message : err);
  }

  const res = NextResponse.json({ success: true }, { headers: NO_STORE });
  const base = cookieBaseFor(AUTH_STORAGE_KEY);
  for (let i = 0; i < MAX_CHUNKS; i++) {
    if (req.cookies.get(`${base}.${i}`)) res.cookies.set(`${base}.${i}`, '', { path: '/', maxAge: 0 });
  }
  return res;
}
