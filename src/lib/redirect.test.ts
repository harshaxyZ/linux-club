import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './redirect';

describe('safeRedirectPath', () => {
  it.each(['/apply', '/admin', '/account?tab=1', '/apply#form'])('keeps same-origin path %s', (p) => {
    expect(safeRedirectPath(p, '/apply')).toBe(p);
  });

  // Regression: `/\evil.example` passed the old startsWith('/') && !startsWith('//')
  // check and the callback redirected to https://evil.example (found on the
  // deployed preview).
  it.each([
    '/\\evil.example',
    '/\\/evil.example',
    '//evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    'https://evil.example',
    'evil.example',
    'javascript:alert(1)',
    '',
  ])('rejects %j', (p) => {
    expect(safeRedirectPath(p, '/apply')).toBe('/apply');
  });

  it('handles null and undefined', () => {
    expect(safeRedirectPath(null, '/x')).toBe('/x');
    expect(safeRedirectPath(undefined)).toBe('/');
  });
});
