import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  getClientIp,
  isValidEmail,
  isValidPhone,
  isValidUrl,
  normalizePhone,
  sanitizeFilterValue,
} from './security';

describe('normalizePhone / isValidPhone', () => {
  it.each([
    ['+91 98765 43210', '9876543210'],
    ['091-98765-43210', '9876543210'],
    ['0098765 43210', '9876543210'],
    ['9876543210', '9876543210'],
    ['98765432109', '9876543210'],
  ])('normalizes %s', (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });

  it('accepts only Indian mobile prefixes', () => {
    expect(isValidPhone('9876543210')).toBe(true);
    expect(isValidPhone('5876543210')).toBe(false);
    expect(isValidPhone('987654321')).toBe(false);
  });
});

describe('isValidEmail', () => {
  it('accepts ordinary addresses and rejects junk', () => {
    expect(isValidEmail('a.b@dbit.in')).toBe(true);
    expect(isValidEmail('no-at-sign')).toBe(false);
    expect(isValidEmail('a@b.c')).toBe(false);
    expect(isValidEmail(`${'a'.repeat(250)}@x.com`)).toBe(false);
  });
});

describe('isValidUrl', () => {
  it('allows only http(s)', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(isValidUrl('ftp://example.com')).toBe(false);
  });
});

describe('sanitizeFilterValue', () => {
  it('strips characters that would inject PostgREST or() terms', () => {
    expect(sanitizeFilterValue('a,status.eq.accepted')).toBe('astatus.eq.accepted');
    expect(sanitizeFilterValue('x),(id.neq.0')).toBe('xid.neq.0');
    expect(sanitizeFilterValue('50%_off')).toBe('50off');
  });

  it('keeps search-meaningful characters and caps length', () => {
    expect(sanitizeFilterValue('mithun@gmail.com')).toBe('mithun@gmail.com');
    expect(sanitizeFilterValue('x'.repeat(200))).toHaveLength(80);
  });
});

describe('escapeHtml', () => {
  it('escapes the five HTML-significant characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
});

describe('getClientIp', () => {
  it('prefers cf-connecting-ip over a spoofable x-forwarded-for', () => {
    // Regression: Cloudflare appends to X-Forwarded-For, so its first entry is
    // whatever the client sent. Keying rate limits on it let one attacker pick
    // a fresh IP bucket per request.
    const h = new Headers({ 'x-forwarded-for': '1.2.3.4, 203.0.113.9', 'cf-connecting-ip': '203.0.113.9' });
    expect(getClientIp(h)).toBe('203.0.113.9');
  });

  it('falls back to x-real-ip, then x-forwarded-for, then unknown', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '10.0.0.1', 'x-forwarded-for': '1.1.1.1' }))).toBe('10.0.0.1');
    expect(getClientIp(new Headers({ 'x-forwarded-for': ' 1.1.1.1 , 2.2.2.2' }))).toBe('1.1.1.1');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});
