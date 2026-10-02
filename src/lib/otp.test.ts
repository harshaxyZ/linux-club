import { describe, expect, it } from 'vitest';
import { OTP_ACCEPTED_BODY, shouldSendOtp } from './otp';

describe('send-otp response contract', () => {
  it('sends codes for applicant sign-in to any address', () => {
    expect(shouldSendOtp('apply', false)).toBe(true);
  });

  it('sends admin codes only to reviewers', () => {
    expect(shouldSendOtp('admin', true)).toBe(true);
    expect(shouldSendOtp('admin', false)).toBe(false);
  });

  // Regression: non-reviewers got 403 "Not authorized." and reviewers got 200
  // with the code length, so the endpoint revealed who has console access.
  // Both paths now return this single body.
  it('uses one body that reveals neither access nor code length', () => {
    expect(OTP_ACCEPTED_BODY.success).toBe(true);
    expect(Object.keys(OTP_ACCEPTED_BODY).sort()).toEqual(['message', 'success']);
    expect(JSON.stringify(OTP_ACCEPTED_BODY)).not.toMatch(/authori|admin|length/i);
    expect(Object.isFrozen(OTP_ACCEPTED_BODY)).toBe(true);
  });
});
