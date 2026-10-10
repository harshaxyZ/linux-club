import { createClient as createSupabase, type SupabaseClient, type User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { env } from '../env';
import {
  AUTH_STORAGE_KEY,
  type CookieJar,
  hasSessionCookie,
  isLegacySupabaseCookie,
  sealedCookieStorage,
} from '../session-crypto';

/**
 * Server-only Supabase auth client whose session lives in sealed httpOnly
 * cookies. The browser never receives a Supabase URL, key, JWT or cookie name
 * containing the project ref; it only talks to /api/auth/* on this origin.
 */

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

type Write = { value: string; maxAge: number };

/**
 * A jar that records writes so they can be copied onto whichever response the
 * route returns (redirects included), and reads its own writes back so auth-js
 * sees a refreshed session within the same request.
 */
export function bufferedJar(read: (name: string) => string | undefined) {
  const writes = new Map<string, Write>();
  const jar: CookieJar = {
    get(name) {
      const w = writes.get(name);
      if (w) return w.maxAge === 0 ? undefined : w.value;
      return read(name);
    },
    set(name, value, maxAge) {
      writes.set(name, { value, maxAge });
    },
    delete(name) {
      writes.set(name, { value: '', maxAge: 0 });
    },
  };
  return { jar, writes };
}

export function applyWrites(res: NextResponse, writes: Map<string, Write>): void {
  for (const [name, w] of writes) res.cookies.set(name, w.value, cookieOptions(w.maxAge));
}

export function sessionClient(jar: CookieJar): SupabaseClient {
  return createSupabase(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: sealedCookieStorage(jar, env.sessionSecret),
      storageKey: AUTH_STORAGE_KEY,
      persistSession: true,
      // No timers in a Worker: refresh happens on demand when a request finds
      // an expired access token (proxy.ts and getUser both do this).
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  });
}

/** Session client for a route handler that returns its own NextResponse (redirects). */
export function requestSession(req: NextRequest) {
  const { jar, writes } = bufferedJar((name) => req.cookies.get(name)?.value);
  return { supabase: sessionClient(jar), jar, writes };
}

/** Jar over next/headers cookies(), for route handlers that return plain JSON. */
async function headersJar(): Promise<CookieJar> {
  const store = await cookies();
  const { jar } = bufferedJar((name) => store.get(name)?.value);
  return {
    get: jar.get,
    set(name, value, maxAge) {
      jar.set(name, value, maxAge);
      try {
        store.set(name, value, cookieOptions(maxAge));
      } catch {
        // Server Components cannot write cookies; proxy.ts refreshes there.
      }
    },
    delete(name) {
      jar.delete(name);
      try {
        store.set(name, '', cookieOptions(0));
      } catch {
        /* see above */
      }
    },
  };
}

/** The signed-in user, verified with Supabase (getUser), or null. */
export async function currentUser(): Promise<User | null> {
  const jar = await headersJar();
  if (!hasSessionCookie(jar)) return null;
  try {
    const { data, error } = await sessionClient(jar).auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  } catch (err) {
    console.error('Session check failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

/** Session client over next/headers cookies, for JSON route handlers (verify-otp, signout). */
export async function routeSession(): Promise<SupabaseClient> {
  return sessionClient(await headersJar());
}

/**
 * Called from proxy.ts on every matched request. Refreshes an expired access
 * token (getSession only hits Supabase when it must) and forwards the new
 * cookies to both the route and the browser. Also deletes the pre-change
 * `sb-<ref>-auth-token*` cookies, which exposed the project ref.
 */
export async function refreshSessionCookies(request: NextRequest, next: (req: NextRequest) => NextResponse) {
  const { jar, writes } = bufferedJar((name) => request.cookies.get(name)?.value);
  if (hasSessionCookie(jar)) {
    try {
      await sessionClient(jar).auth.getSession();
    } catch (err) {
      console.error('Session refresh failed:', err instanceof Error ? err.message : err);
    }
  }
  for (const [name, w] of writes) {
    if (w.maxAge === 0) request.cookies.delete(name);
    else request.cookies.set(name, w.value);
  }
  const res = next(request);
  applyWrites(res, writes);
  for (const c of request.cookies.getAll()) {
    if (isLegacySupabaseCookie(c.name)) res.cookies.set(c.name, '', { path: '/', maxAge: 0 });
  }
  return res;
}
