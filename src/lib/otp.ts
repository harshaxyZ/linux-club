/**
 * Response contract for POST /api/auth/send-otp.
 *
 * The admin sign-in form used to get 403 "Not authorized." for an address
 * without console access and 200 for one with it, so any visitor could test
 * which emails are reviewers. Every accepted request now gets the same body,
 * whether or not a code was actually sent; the admin routes still refuse a
 * non-admin who signs in (isAdmin), so nothing is granted by the silence.
 *
 * The body also no longer carries the code length: an admin address got the
 * real length and a non-admin would not, which was a second, quieter tell.
 */
export const OTP_ACCEPTED_BODY = Object.freeze({
  success: true,
  message: 'If this address can sign in here, a code is on its way.',
});

export type OtpPurpose = 'admin' | 'apply';

/**
 * Whether a code should really be generated and mailed.
 * Applicant sign-in is open to anyone; admin codes only go to reviewers.
 */
export function shouldSendOtp(purpose: OtpPurpose, isReviewer: boolean): boolean {
  return purpose === 'apply' || isReviewer;
}
