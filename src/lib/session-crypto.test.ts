import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUTH_STORAGE_KEY,
  MAX_CHUNKS,
  type CookieJar,
  assertSessionSecret,
  cookieBaseFor,
  hasSessionCookie,
  isLegacySupabaseCookie,
  pkceChallenge,
  safeEqual,
  seal,
  sealedCookieStorage,
  splitChunks,
  unseal,
  withQuery,
} from './session-crypto';
import { toPublicUser } from './session-user';

const SECRET = 'test-secret-that-is-long-enough-0123456789';

function memoryJar(): CookieJar & { all: Map<string, string> } {
  const all = new Map<string, string>();
  return {
    all,
    get: (n) => all.get(n),
    set: (n, v) => void all.set(n, v),
    delete: (n) => void all.delete(n),
  };
}

describe('seal / unseal', () => {
  it('round-trips and produces opaque base64url', async () => {
    const sealed = await seal('{"access_token":"eyJ..."}', SECRET, 'k');
    expect(sealed).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(sealed).not.toContain('access_token');
    expect(await unseal(sealed, SECRET, 'k')).toBe('{"access_token":"eyJ..."}');
  });

  it('rejects tampering, another key and another purpose', async () => {
    const sealed = await seal('payload', SECRET, 'k');
    const flipped = sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21);
    expect(await unseal(flipped, SECRET, 'k')).toBeNull();
    expect(await unseal(sealed, `${SECRET}x`, 'k')).toBeNull();
    expect(await unseal(sealed, SECRET, 'other')).toBeNull();
    expect(await unseal('not*base64', SECRET, 'k')).toBeNull();
    expect(await unseal('', SECRET, 'k')).toBeNull();
  });

  it('refuses a missing or short secret instead of sealing with it', async () => {
    expect(() => assertSessionSecret('')).toThrow(/SESSION_SECRET/);
    expect(() => assertSessionSecret('short')).toThrow(/SESSION_SECRET/);
    await expect(seal('x', 'short', 'k')).rejects.toThrow(/SESSION_SECRET/);
  });
});

describe('sealedCookieStorage', () => {
  it('stores a large session in chunks and reads it back', async () => {
    const jar = memoryJar();
    const storage = sealedCookieStorage(jar, SECRET);
    const session = JSON.stringify({ access_token: 'a'.repeat(5000), refresh_token: 'r' });
    await storage.setItem(AUTH_STORAGE_KEY, session);
    const base = cookieBaseFor(AUTH_STORAGE_KEY);
    expect(jar.all.has(`${base}.0`)).toBe(true);
    expect(jar.all.has(`${base}.1`)).toBe(true);
    for (const v of jar.all.values()) expect(v.length).toBeLessThanOrEqual(3500);
    expect(await storage.getItem(AUTH_STORAGE_KEY)).toBe(session);
    expect(hasSessionCookie(jar)).toBe(true);
  });

  it('drops stale tail chunks when the session shrinks, and removes all on sign-out', async () => {
    const jar = memoryJar();
    const storage = sealedCookieStorage(jar, SECRET);
    await storage.setItem(AUTH_STORAGE_KEY, 'x'.repeat(8000));
    await storage.setItem(AUTH_STORAGE_KEY, 'small');
    expect([...jar.all.keys()]).toEqual([`${cookieBaseFor(AUTH_STORAGE_KEY)}.0`]);
    expect(await storage.getItem(AUTH_STORAGE_KEY)).toBe('small');
    await storage.removeItem(AUTH_STORAGE_KEY);
    expect(jar.all.size).toBe(0);
    expect(await storage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('keeps the PKCE verifier separate from the session', async () => {
    const jar = memoryJar();
    const storage = sealedCookieStorage(jar, SECRET);
    await storage.setItem(`${AUTH_STORAGE_KEY}-code-verifier`, 'verifier');
    expect(hasSessionCookie(jar)).toBe(false);
    expect(await storage.getItem(`${AUTH_STORAGE_KEY}-code-verifier`)).toBe('verifier');
    expect(await storage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('refuses a session too large for MAX_CHUNKS cookies', async () => {
    const storage = sealedCookieStorage(memoryJar(), SECRET);
    await expect(storage.setItem(AUTH_STORAGE_KEY, 'x'.repeat(3500 * MAX_CHUNKS))).rejects.toThrow(/too large/);
  });

  // Regression: cookie names used to be sb-<project-ref>-auth-token, which
  // gave the Supabase project away in devtools.
  it('uses cookie names without the project ref and recognises the old ones', () => {
    expect(cookieBaseFor(AUTH_STORAGE_KEY)).toBe('ossc_auth');
    expect(isLegacySupabaseCookie('sb-noaucjjnhpxuyyskzihl-auth-token')).toBe(true);
    expect(isLegacySupabaseCookie('sb-noaucjjnhpxuyyskzihl-auth-token.1')).toBe(true);
    expect(isLegacySupabaseCookie('sb-noaucjjnhpxuyyskzihl-auth-token-code-verifier')).toBe(true);
    expect(isLegacySupabaseCookie('ossc_auth.0')).toBe(false);
    expect(isLegacySupabaseCookie('did')).toBe(false);
  });
});

describe('helpers', () => {
  it('computes the RFC 7636 S256 challenge', async () => {
    expect(await pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('compares strings safely', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });

  it('splits into chunks', () => {
    expect(splitChunks('abcdef', 4)).toEqual(['abcd', 'ef']);
    expect(splitChunks('', 4)).toEqual(['']);
  });

  // Regression: the callback built `${next}?error=x`, which gave `/a?b=1?error=x`.
  it('appends a query parameter correctly', () => {
    expect(withQuery('/apply', 'error', 'oauth')).toBe('/apply?error=oauth');
    expect(withQuery('/apply?step=2', 'error', 'oauth')).toBe('/apply?step=2&error=oauth');
    expect(withQuery('/apply#top', 'error', 'x')).toBe('/apply?error=x#top');
  });

  it('exposes only id, email and name to the browser', () => {
    const u = toPublicUser({
      id: 'u1',
      email: 'a@b.co',
      user_metadata: { full_name: '  Ada  ', iss: 'https://ref.supabase.co/auth/v1', avatar_url: 'x' },
    });
    expect(u).toEqual({ id: 'u1', email: 'a@b.co', name: 'Ada' });
    expect(toPublicUser({ id: 'u2' })).toEqual({ id: 'u2', email: null, name: null });
  });
});

/* ------------------------------------------------- bundle boundary guard */

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [p] : [];
  });
}

// Regression: AuthGate and the apply/admin/account pages created a browser
// Supabase client, which inlined the project URL and anon key (a JWT naming
// the project) into the public bundle. Client code must only call /api/*.
describe('client code never touches Supabase', () => {
  const root = join(__dirname, '..');
  const clientFiles = walk(root).filter((f) => /^\s*['"]use client['"]/.test(readFileSync(f, 'utf8')));

  it('finds the client components', () => {
    expect(clientFiles.length).toBeGreaterThan(5);
  });

  it.each(clientFiles.map((f) => [f.slice(root.length + 1)]))('%s', (rel) => {
    const src = readFileSync(join(root, rel), 'utf8');
    expect(src).not.toMatch(/from ['"]@supabase\//);
    expect(src).not.toMatch(/lib\/supabase\//);
    expect(src).not.toMatch(/from ['"](\.\.\/)+lib\/env['"]|from ['"]@\/lib\/env['"]/);
    expect(src).not.toMatch(/NEXT_PUBLIC_SUPABASE/);
  });
});
