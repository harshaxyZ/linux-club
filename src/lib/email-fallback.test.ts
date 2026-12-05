import { describe, expect, it } from 'vitest';
import {
  brevoStatusMayHaveDelivered,
  ChannelError,
  resendErrorMayHaveDelivered,
  sendEmail,
  smtpErrorMayHaveDelivered,
  type Channel,
} from './email';

const msg = { to: 'a@example.com', subject: 's', html: '<p>h</p>' };

function channels(firstError: Error) {
  const sent: string[] = [];
  const list: Channel[] = [
    {
      id: 'resend',
      kind: 'resend',
      send: async () => {
        throw firstError;
      },
    },
    {
      id: 'brevo',
      kind: 'brevo',
      send: async () => {
        sent.push('brevo');
      },
    },
  ];
  return { list, sent };
}

describe('sendEmail fallback', () => {
  // Regression: Resend delivered, reported application_error, and Brevo sent a
  // second copy of the decision email.
  it('does not fall back after an ambiguous failure', async () => {
    const { list, sent } = channels(new ChannelError('application_error: fetch failed', true));
    await expect(sendEmail(msg, list)).rejects.toThrow(/uncertain/);
    expect(sent).toEqual([]);
  });

  it('treats unclassified errors as possibly delivered', async () => {
    const { list, sent } = channels(new Error('boom'));
    await expect(sendEmail(msg, list)).rejects.toThrow(/uncertain/);
    expect(sent).toEqual([]);
  });

  it('falls back when the first provider definitely refused', async () => {
    const { list, sent } = channels(new ChannelError('validation_error: bad from', false));
    const result = await sendEmail(msg, list);
    expect(result.channel).toBe('brevo');
    expect(sent).toEqual(['brevo']);
  });
});

describe('failure classification', () => {
  it('Resend: only network or 500 errors are ambiguous', () => {
    expect(resendErrorMayHaveDelivered('application_error')).toBe(true);
    expect(resendErrorMayHaveDelivered('internal_server_error')).toBe(true);
    expect(resendErrorMayHaveDelivered(undefined)).toBe(true);
    expect(resendErrorMayHaveDelivered('validation_error')).toBe(false);
    expect(resendErrorMayHaveDelivered('rate_limit_exceeded')).toBe(false);
    expect(resendErrorMayHaveDelivered('invalid_api_Key')).toBe(false);
  });

  it('SMTP: pre-delivery codes fall back, socket trouble does not', () => {
    expect(smtpErrorMayHaveDelivered({ code: 'EAUTH' })).toBe(false);
    expect(smtpErrorMayHaveDelivered({ code: 'ECONNECTION' })).toBe(false);
    expect(smtpErrorMayHaveDelivered({ code: 'EMESSAGE' })).toBe(false);
    expect(smtpErrorMayHaveDelivered({ code: 'ETIMEDOUT' })).toBe(true);
    expect(smtpErrorMayHaveDelivered({ code: 'ESOCKET' })).toBe(true);
    expect(smtpErrorMayHaveDelivered(new Error('x'))).toBe(true);
  });

  it('Brevo: 4xx is a refusal, 5xx is ambiguous', () => {
    expect(brevoStatusMayHaveDelivered(401)).toBe(false);
    expect(brevoStatusMayHaveDelivered(400)).toBe(false);
    expect(brevoStatusMayHaveDelivered(500)).toBe(true);
    expect(brevoStatusMayHaveDelivered(503)).toBe(true);
  });
});
