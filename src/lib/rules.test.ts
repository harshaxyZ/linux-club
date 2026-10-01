import { describe, expect, it } from 'vitest';
import { canApplicantEdit, isDecided } from './application-rules';
import { reviewerRemovalError } from './reviewers';
import { formatTestDate, isNotifyingStatus } from './email-decision';
import { maskEmail } from './applications';
import { hasDeviceCookie, resolveDeviceId } from './device';
import { cleanEnvValue } from './env-value';
import { applicationsAccepting, closedMessageFor, DEFAULT_CLOSED_MESSAGE, type AppSettings } from './settings';

const cookies = (entries: Record<string, string>) => ({
  get: (name: string) => (name in entries ? { value: entries[name] } : undefined),
});

describe('application rules', () => {
  it('locks decided applications against applicant edits', () => {
    // Regression: resubmitting the form overwrote status with 'pending', so a
    // rejected applicant could undo the rejection by saving again.
    expect(canApplicantEdit('rejected')).toBe(false);
    expect(canApplicantEdit('accepted')).toBe(false);
    expect(canApplicantEdit('pending')).toBe(true);
    expect(canApplicantEdit('under_review')).toBe(true);
    expect(canApplicantEdit(undefined)).toBe(true);
    expect(isDecided('accepted')).toBe(true);
  });
});

describe('reviewerRemovalError', () => {
  const envAdmins = ['Lead@DBIT.in'];

  it('refuses self-removal', () => {
    expect(reviewerRemovalError({ target: 'me@x.in', actor: 'ME@x.in', envAdmins })).toMatch(/own access/);
  });

  it('refuses ADMIN_EMAILS entries, case-insensitively', () => {
    expect(reviewerRemovalError({ target: 'lead@dbit.in', actor: 'me@x.in', envAdmins })).toMatch(/ADMIN_EMAILS/);
  });

  it('allows removing another console-added reviewer', () => {
    expect(reviewerRemovalError({ target: 'other@x.in', actor: 'me@x.in', envAdmins })).toBeNull();
  });
});

describe('formatTestDate', () => {
  it('formats a real date and rejects impossible ones', () => {
    expect(formatTestDate('2026-10-16')).toBe('Friday, 16 October 2026');
    expect(formatTestDate('2026-02-30')).toBeNull();
    expect(formatTestDate('16/10/2026')).toBeNull();
  });

  it('notifies only on decisions', () => {
    expect(isNotifyingStatus('accepted')).toBe(true);
    expect(isNotifyingStatus('under_review')).toBe(false);
  });
});

describe('maskEmail', () => {
  it('keeps the first two characters and the domain', () => {
    expect(maskEmail('mithun@gmail.com')).toBe('mi****@gmail.com');
    expect(maskEmail('ab@x.in')).toBe('ab***@x.in');
    expect(maskEmail('garbage')).toBe('another account');
  });
});

describe('device id', () => {
  it('prefers the httpOnly cookie over the header', () => {
    const h = new Headers({ 'x-device-id': 'header-id-123' });
    expect(resolveDeviceId(h, cookies({ did: 'cookie-id-123' }))).toBe('cookie-id-123');
    expect(resolveDeviceId(h, cookies({}))).toBe('header-id-123');
  });

  it('ignores malformed ids', () => {
    expect(resolveDeviceId(new Headers({ 'x-device-id': 'bad id!' }), cookies({}))).toBeNull();
  });

  it('only treats the cookie as a trusted device', () => {
    expect(hasDeviceCookie(cookies({ did: 'cookie-id-123' }))).toBe(true);
    expect(hasDeviceCookie(cookies({}))).toBe(false);
    expect(hasDeviceCookie(cookies({ did: 'x' }))).toBe(false);
  });
});

describe('cleanEnvValue', () => {
  it('strips BOMs, zero-width characters and a surrounding quote pair', () => {
    expect(cleanEnvValue('\uFEFFhttps://x.supabase.co')).toBe('https://x.supabase.co');
    expect(cleanEnvValue('"OSSC <a@b.in>"')).toBe('OSSC <a@b.in>');
    expect(cleanEnvValue(" 'v' ")).toBe('v');
    expect(cleanEnvValue(undefined)).toBe('');
  });
});

describe('application window', () => {
  const base: AppSettings = {
    applicationsOpen: true,
    closedMessage: null,
    closesAt: null,
    updatedAt: null,
    updatedBy: null,
  };
  const now = new Date('2026-10-01T12:00:00Z');

  it('respects the toggle and the deadline', () => {
    expect(applicationsAccepting(base, now)).toBe(true);
    expect(applicationsAccepting({ ...base, applicationsOpen: false }, now)).toBe(false);
    expect(applicationsAccepting({ ...base, closesAt: '2026-10-01T11:59:59Z' }, now)).toBe(false);
    expect(applicationsAccepting({ ...base, closesAt: '2026-10-02T00:00:00Z' }, now)).toBe(true);
  });

  it('falls back to the default closed message', () => {
    expect(closedMessageFor({ ...base, closedMessage: '  ' })).toBe(DEFAULT_CLOSED_MESSAGE);
    expect(closedMessageFor({ ...base, closedMessage: 'Back soon' })).toBe('Back soon');
  });
});
