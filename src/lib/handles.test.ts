import { describe, expect, it } from 'vitest';
import {
  extractHandle,
  githubUrlFromHandle,
  isValidGithubHandle,
  isValidLinkedinHandle,
  normalizeGithubHandle,
  normalizeLinkedinHandle,
} from './handles';

describe('handle extraction', () => {
  it('accepts bare names, @names and pasted URLs', () => {
    expect(normalizeGithubHandle('octocat')).toBe('octocat');
    expect(normalizeGithubHandle('@octocat')).toBe('octocat');
    expect(normalizeGithubHandle('https://github.com/octocat/')).toBe('octocat');
    expect(normalizeGithubHandle('github.com/octocat?tab=repos')).toBe('octocat');
    expect(normalizeLinkedinHandle('https://www.linkedin.com/in/jane-doe-123/')).toBe('jane-doe-123');
  });

  it('returns empty for empty input', () => {
    expect(extractHandle('   ', ['github.com'])).toBe('');
  });
});

describe('GitHub handle rules', () => {
  it.each(['octocat', 'a', 'a-b-c', 'A1'.repeat(19) + 'z'])('accepts %s', (h) => {
    expect(isValidGithubHandle(h)).toBe(true);
  });

  it.each(['-lead', 'trail-', 'dou--ble', 'a'.repeat(40), 'has space', 'x/y'])('rejects %s', (h) => {
    expect(isValidGithubHandle(h)).toBe(false);
  });

  it('builds the canonical profile URL', () => {
    expect(githubUrlFromHandle('octocat')).toBe('https://github.com/octocat');
  });
});

describe('LinkedIn handle rules', () => {
  it('is permissive but blocks path and query characters', () => {
    expect(isValidLinkedinHandle('jane-doe-123')).toBe(true);
    expect(isValidLinkedinHandle('x')).toBe(false);
    expect(isValidLinkedinHandle('a/b')).toBe(false);
    expect(isValidLinkedinHandle('a?b')).toBe(false);
  });
});
