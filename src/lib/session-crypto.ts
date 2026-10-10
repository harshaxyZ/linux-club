/**
 * Server-held sessions in sealed (AES-256-GCM) cookies.
 *
 * Why: the browser used to hold the Supabase session itself. Its cookie was
 * named `sb-<project-ref>-auth-token` and carried JWTs whose `iss` claim is the
 * Supabase URL, and the bundle shipped the URL and the anon key (a JWT that
 * also embeds the ref). Anyone opening devtools could read the project address.
 * Now only the Worker talks to Supabase. The browser gets opaque, httpOnly
 * cookies it can neither read from script nor decode.
 *
 * Everything here is pure (WebCrypto only) so it runs in workerd and in Vitest.
 */

const IV_BYTES = 12;
/** Browsers cap a cookie near 4096 bytes including name and attributes. */
export const COOKIE_CHUNK_SIZE = 3500;
/** Hard ceiling so a corrupt cookie set cannot make us read forever. */
export const MAX_CHUNKS = 6;

const keyCache = new Map<string, Promise<CryptoKey>>();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** A short or guessable key would make every session forgeable, so refuse it. */
export function assertSessionSecret(secret: string): void {
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 random characters.');
  }
}

function aesKey(secret: string): Promise<CryptoKey> {
  assertSessionSecret(secret);
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(`ossc-session-v1:${secret}`))
      .then((raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']));
    keyCache.set(secret, key);
  }
  return key;
}

/**
 * Encrypts and authenticates `plaintext`. `purpose` is bound as additional data
 * so a sealed PKCE verifier cannot be replayed as a session cookie.
 */
export async function seal(plaintext: string, secret: string, purpose: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(purpose) },
    await aesKey(secret),
    new TextEncoder().encode(plaintext)
  );
  const out = new Uint8Array(IV_BYTES + cipher.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(cipher), IV_BYTES);
  return toBase64Url(out);
}

/** Returns null for anything tampered, truncated, sealed for another purpose or with another key. */
export async function unseal(sealed: string, secret: string, purpose: string): Promise<string | null> {
  const bytes = fromBase64Url(sealed);
  if (!bytes || bytes.length <= IV_BYTES + 16) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, IV_BYTES), additionalData: new TextEncoder().encode(purpose) },
      await aesKey(secret),
      bytes.slice(IV_BYTES)
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

export function splitChunks(value: string, size = COOKIE_CHUNK_SIZE): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += size) chunks.push(value.slice(i, i + size));
  return chunks.length > 0 ? chunks : [''];
}

/** Minimal cookie access shared by route handlers, the proxy and tests. */
export interface CookieJar {
  get(name: string): string | undefined;
  set(name: string, value: string, maxAgeSeconds: number): void;
  delete(name: string): void;
}

/** Storage key used by auth-js; it appends `-code-verifier` for the PKCE verifier. */
export const AUTH_STORAGE_KEY = 'ossc-auth';

/** Cookie base name for an auth-js storage key: `ossc-auth` -> `ossc_auth`. */
export function cookieBaseFor(storageKey: string): string {
  return storageKey.replace(/[^A-Za-z0-9]/g, '_').toLowerCase();
}

function maxAgeFor(storageKey: string): number {
  // The PKCE verifier only has to survive one round trip to Google.
  if (storageKey.endsWith('code-verifier')) return 10 * 60;
  // Supabase refresh tokens do not expire by default; sign-in lasts 30 days.
  return 30 * 24 * 60 * 60;
}

/**
 * auth-js `storage` adapter backed by sealed, chunked cookies.
 * Cookie values are opaque base64url, so no project ref or JWT reaches the browser.
 */
export function sealedCookieStorage(jar: CookieJar, secret: string) {
  return {
    async getItem(key: string): Promise<string | null> {
      const base = cookieBaseFor(key);
      let joined = '';
      for (let i = 0; i < MAX_CHUNKS; i++) {
        const part = jar.get(`${base}.${i}`);
        if (part === undefined) break;
        joined += part;
      }
      if (!joined) return null;
      return unseal(joined, secret, key);
    },
    async setItem(key: string, value: string): Promise<void> {
      const base = cookieBaseFor(key);
      const chunks = splitChunks(await seal(value, secret, key));
      if (chunks.length > MAX_CHUNKS) throw new Error(`Session for ${key} is too large for cookies.`);
      const maxAge = maxAgeFor(key);
      chunks.forEach((chunk, i) => jar.set(`${base}.${i}`, chunk, maxAge));
      // A shorter session must not leave stale tail chunks behind.
      for (let i = chunks.length; i < MAX_CHUNKS; i++) {
        if (jar.get(`${base}.${i}`) !== undefined) jar.delete(`${base}.${i}`);
      }
    },
    async removeItem(key: string): Promise<void> {
      const base = cookieBaseFor(key);
      for (let i = 0; i < MAX_CHUNKS; i++) {
        if (jar.get(`${base}.${i}`) !== undefined) jar.delete(`${base}.${i}`);
      }
    },
  };
}

/** True when the request carries any session chunk, so anonymous requests skip Supabase entirely. */
export function hasSessionCookie(jar: Pick<CookieJar, 'get'>): boolean {
  return jar.get(`${cookieBaseFor(AUTH_STORAGE_KEY)}.0`) !== undefined;
}

/** Cookies written by @supabase/ssr before this change; deleted on sight. */
export function isLegacySupabaseCookie(name: string): boolean {
  return /^sb-[a-z0-9]+-auth-token/.test(name);
}

/* --------------------------------------------------------- Google (PKCE) */

/** RFC 7636 S256 code challenge. */
export async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

export function randomToken(bytes = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** Constant-time string comparison for the OAuth `state`. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Appends a query parameter without producing `?a=1?error=x` when the path already has a query. */
export function withQuery(path: string, key: string, value: string): string {
  const [beforeHash, hash] = path.split('#', 2);
  const sep = beforeHash.includes('?') ? '&' : '?';
  return `${beforeHash}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}${hash ? `#${hash}` : ''}`;
}
