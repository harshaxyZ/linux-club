import { NextRequest, NextResponse } from 'next/server';
import { routeSession } from '@/lib/supabase/server';
import { getClientIp, isValidEmail, normalizeEmail } from '@/lib/security';
import { rateLimitAll } from '@/lib/rate-limit';
import { crossOriginDenied, isSameOrigin } from '@/lib/request';
import { toPublicUser } from '@/lib/session-user';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;

/**
 * Verifies an email sign-in code on the server and starts the session.
 *
 * Previously the browser called supabase.auth.verifyOtp directly, which is what
 * put the Supabase URL and anon key in the bundle. The code now comes here, and
 * the session is written to sealed httpOnly cookies.
 *
 * Rate limited per email and per IP so the code cannot be brute-forced through
 * this endpoint (Supabase limits verification attempts on its side too).
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return crossOriginDenied();

  const body = await req.json().catch(() => ({}));
  const rawEmail = String(body.email ?? '');
  const token = String(body.token ?? '').trim();
  if (!isValidEmail(rawEmail) || !/^\d{6,10}$/.test(token)) {
    return NextResponse.json({ error: 'Enter the code from the email.' }, { status: 400, headers: NO_STORE });
  }
  const email = normalizeEmail(rawEmail);

  const ip = getClientIp(req.headers);
  const allowed = await rateLimitAll([
    { key: `verify-otp:email:${email}`, limit: 10, windowMs: 60 * 60 * 1000 },
    { key: `verify-otp:ip:${ip}`, limit: 30, windowMs: 60 * 60 * 1000 },
  ]);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Request a new code later.' },
      { status: 429, headers: NO_STORE }
    );
  }

  try {
    const supabase = await routeSession();
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'magiclink' });
    if (error || !data.user) {
      console.error('verify-otp rejected:', error?.message ?? 'no user');
      return NextResponse.json({ error: 'That code is wrong or has expired.' }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json({ user: toPublicUser(data.user) }, { headers: NO_STORE });
  } catch (err) {
    console.error('verify-otp error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Could not verify the code.' }, { status: 500, headers: NO_STORE });
  }
}
