import { NextRequest, NextResponse } from 'next/server';
import { adminClient, isAdminEmail } from '@/lib/auth';
import { env } from '@/lib/env';
import { sendEmail, otpEmailHtml } from '@/lib/email';
import { getClientIp, isValidEmail, normalizeEmail } from '@/lib/security';
import { rateLimitAll } from '@/lib/rate-limit';
import { ensureDeviceCookie, hasDeviceCookie, resolveDeviceId } from '@/lib/device';
import { crossOriginDenied, isSameOrigin } from '@/lib/request';
import { OTP_ACCEPTED_BODY, shouldSendOtp, type OtpPurpose } from '@/lib/otp';
import { hostnameOf, verifyTurnstile } from '@/lib/turnstile';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

function randomPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/**
 * Passwordless email OTP via Supabase, delivered through Resend (primary)
 * with Brevo fallback. We mint Supabase's own `email_otp` with
 * admin.generateLink, then deliver that code ourselves so the project never
 * depends on Supabase SMTP.
 *
 * Client verifies with: supabase.auth.verifyOtp({ email, token, type: 'magiclink' })
 *
 * Abuse controls: same-origin POST, required device id, a Cloudflare Turnstile
 * token (src/lib/turnstile.ts), and durable rate-limit buckets (per email, per
 * device, per IP).
 */
export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return crossOriginDenied();

    const deviceId = resolveDeviceId(req.headers, req.cookies);
    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device verification missing. Reload and try again.' },
        { status: 400, headers: NO_STORE }
      );
    }
    // The header is client-chosen, so a script can rotate it to get a fresh
    // device bucket every time. Cookie-less requests (first visit, or rotation)
    // therefore also share a per-IP "new device" bucket, which bounds rotation
    // without affecting a returning browser that carries the httpOnly cookie.
    const trustedDevice = hasDeviceCookie(req.cookies);

    const body = await req.json().catch(() => ({}));
    const rawEmail = String(body.email ?? '');
    const purpose: OtpPurpose = body.purpose === 'admin' ? 'admin' : 'apply';

    if (!isValidEmail(rawEmail)) {
      return NextResponse.json({ error: 'Valid email required.' }, { status: 400, headers: NO_STORE });
    }
    const email = normalizeEmail(rawEmail);
    const ip = getClientIp(req.headers);

    // Turnstile runs before the rate limits: otherwise a script without a
    // solved challenge could still drain the per-email bucket of somebody
    // else's address and lock them out of email sign-in for an hour.
    const captcha = await verifyTurnstile({
      token: body.turnstileToken,
      secret: env.turnstileSecret,
      remoteIp: ip,
      expectedHostnames: [hostnameOf(req.url), hostnameOf(env.appUrl)],
      nodeEnv: process.env.NODE_ENV,
    });
    if (!captcha.ok) {
      if (captcha.reason === 'not-configured' || captcha.reason === 'unavailable') {
        console.error('send-otp: Turnstile %s %s', captcha.reason, captcha.codes.join(','));
        return NextResponse.json(
          { error: 'Email sign-in is unavailable right now. Try Google sign-in.' },
          { status: 503, headers: NO_STORE }
        );
      }
      return NextResponse.json(
        { error: 'Human verification failed. Complete the check and try again.' },
        { status: 403, headers: NO_STORE }
      );
    }

    // Rate limits run before the reviewer check so probing admin addresses
    // costs the same buckets as requesting real codes.
    const allowed = await rateLimitAll([
      { key: `otp:email:${email}`, limit: 10, windowMs: 60 * 60 * 1000 },
      { key: `otp:device:${deviceId}`, limit: 5, windowMs: 60 * 60 * 1000 },
      { key: `otp:ip:${ip}`, limit: 20, windowMs: 60 * 60 * 1000 },
      trustedDevice ? null : { key: `otp:new-device:ip:${ip}`, limit: 10, windowMs: 60 * 60 * 1000 },
    ]);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many codes requested. Try again in an hour.' },
        { status: 429, headers: NO_STORE }
      );
    }

    // Admin codes go to ADMIN_EMAILS *or* anyone in the admins table. A
    // non-reviewer gets the same response as a reviewer, without a code, so the
    // endpoint cannot be used to discover who has console access.
    const isReviewer = purpose === 'admin' ? await isAdminEmail(email) : false;
    if (!shouldSendOtp(purpose, isReviewer)) {
      const res = NextResponse.json(OTP_ACCEPTED_BODY, { headers: NO_STORE });
      ensureDeviceCookie(res, deviceId, process.env.NODE_ENV === 'production');
      return res;
    }

    const admin = adminClient();
    const redirectTo = `${env.appUrl}/${purpose === 'admin' ? 'admin' : 'apply'}`;

    // generateLink first: it succeeds for every existing user. Only when the
    // address is unknown do we create the account and retry. The previous
    // implementation called listUsers() with no pagination on every request,
    // which pulled the whole user table and silently stopped finding users past
    // the first page.
    let result = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: { redirectTo },
    });

    if (result.error && /not\s*found|user_not_found|no user/i.test(result.error.message)) {
      const { error: createError } = await admin.auth.admin.createUser({
        email,
        password: randomPassword(),
        email_confirm: true,
      });
      if (createError && !/already|exists|registered/i.test(createError.message)) {
        console.error('OTP createUser failed:', createError.message);
        return NextResponse.json({ error: 'Could not start sign-in.' }, { status: 500, headers: NO_STORE });
      }
      result = await admin.auth.admin.generateLink({
        type: 'magiclink',
        email,
        options: { redirectTo },
      });
    }

    const code = result.data?.properties?.email_otp;
    if (result.error || !code) {
      console.error('OTP generateLink failed:', result.error?.message);
      return NextResponse.json({ error: 'Could not start sign-in.' }, { status: 500, headers: NO_STORE });
    }

    try {
      await sendEmail({
        to: email,
        subject: `Your ${purpose === 'admin' ? 'admin' : 'club'} sign-in code`,
        html: otpEmailHtml(code),
      });
    } catch (mailErr) {
      console.error('OTP email delivery failed (resend+brevo):', mailErr);
      return NextResponse.json(
        { error: 'Could not deliver sign-in email. Try Google sign-in.' },
        { status: 502, headers: NO_STORE }
      );
    }

    const res = NextResponse.json(OTP_ACCEPTED_BODY, { headers: NO_STORE });
    ensureDeviceCookie(res, deviceId, process.env.NODE_ENV === 'production');
    return res;
  } catch (err) {
    console.error('send-otp error:', err);
    return NextResponse.json({ error: 'Internal error.' }, { status: 500, headers: NO_STORE });
  }
}
