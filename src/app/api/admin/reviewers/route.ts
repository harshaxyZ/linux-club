import { NextRequest, NextResponse } from 'next/server';
import { adminClient, getSessionUser, isAdmin } from '@/lib/auth';
import { env } from '@/lib/env';
import { isValidEmail, normalizeEmail } from '@/lib/security';
import { rateLimitAll } from '@/lib/rate-limit';
import { crossOriginDenied, isSameOrigin } from '@/lib/request';
import { reviewerRemovalError } from '@/lib/reviewers';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;

export interface ReviewerEntry {
  email: string;
  /** `env` entries come from ADMIN_EMAILS and cannot be removed from the console. */
  source: 'env' | 'table';
  createdAt: string | null;
}

/** Lists everyone with console access: ADMIN_EMAILS plus public.admins. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !(await isAdmin(user.email, user.id))) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403, headers: NO_STORE });
  }

  const { data, error } = await adminClient()
    .from('admins')
    .select('email,created_at')
    .order('created_at', { ascending: true });
  if (error) {
    console.error('Reviewer list failed:', error.message);
    return NextResponse.json({ error: 'Could not load reviewers.' }, { status: 500, headers: NO_STORE });
  }

  const envAdmins = env.adminEmails;
  const reviewers: ReviewerEntry[] = envAdmins.map((email) => ({ email, source: 'env', createdAt: null }));
  for (const row of data ?? []) {
    const email = normalizeEmail(String(row.email ?? ''));
    if (!email || envAdmins.includes(email)) continue;
    reviewers.push({ email, source: 'table', createdAt: row.created_at ?? null });
  }

  return NextResponse.json(
    { reviewers, me: normalizeEmail(user.email ?? '') },
    { headers: NO_STORE }
  );
}

/** Revokes console access for a reviewer that was added through the console. */
export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return crossOriginDenied();

  const user = await getSessionUser();
  if (!user || !(await isAdmin(user.email, user.id))) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403, headers: NO_STORE });
  }
  if (!(await rateLimitAll([{ key: `admin:reviewers:${user.id}`, limit: 20, windowMs: 60 * 60 * 1000 }]))) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429, headers: NO_STORE });
  }

  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(String(body.email ?? ''));
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Valid email required.' }, { status: 400, headers: NO_STORE });
  }

  const refusal = reviewerRemovalError({
    target: email,
    actor: user.email ?? '',
    envAdmins: env.adminEmails,
  });
  if (refusal) {
    return NextResponse.json({ error: refusal }, { status: 400, headers: NO_STORE });
  }

  const { data, error } = await adminClient().from('admins').delete().eq('email', email).select('id');
  if (error) {
    console.error('Reviewer removal failed:', error.message);
    // 23503: the reviewer_removal migration (ON DELETE SET NULL) is not applied.
    const hint =
      error.code === '23503'
        ? ' Apply supabase/migrations/20261001000000_reviewer_removal.sql first.'
        : '';
    return NextResponse.json({ error: `Could not remove reviewer.${hint}` }, { status: 500, headers: NO_STORE });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'No reviewer with that email.' }, { status: 404, headers: NO_STORE });
  }

  console.log(`Reviewer access for ${email} removed by ${user.email}`);
  return NextResponse.json({ success: true }, { headers: NO_STORE });
}
