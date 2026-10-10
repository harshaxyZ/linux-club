import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { toPublicUser } from '@/lib/session-user';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;

/**
 * Who is signed in, for the client. Replaces supabase.auth.getSession() in the
 * browser, which needed the Supabase URL and anon key in the bundle. Returns
 * only id, email and display name: never tokens, provider data or the raw user.
 */
export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user: user ? toPublicUser(user) : null }, { headers: NO_STORE });
}
