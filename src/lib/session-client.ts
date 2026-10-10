'use client';

import { useSyncExternalStore } from 'react';
import type { PublicUser } from './session-user';

/**
 * Browser view of the session, backed by GET /api/auth/session.
 *
 * Replaces the browser Supabase client (getSession / onAuthStateChange /
 * signOut), which needed the Supabase URL and anon key in the bundle. One shared
 * store: after AuthGate verifies a code it calls refreshSession(), and every
 * component using useSession() re-renders, the way onAuthStateChange used to.
 */

export type SessionState =
  | { status: 'loading'; user: null }
  | { status: 'ready'; user: PublicUser | null };

const LOADING: SessionState = { status: 'loading', user: null };

let state: SessionState = LOADING;
let inflight: Promise<PublicUser | null> | null = null;
const listeners = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  for (const l of listeners) l();
}

export function refreshSession(): Promise<PublicUser | null> {
  if (inflight) return inflight;
  inflight = fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' })
    .then(async (res) => {
      const data = (await res.json().catch(() => ({}))) as { user?: PublicUser | null };
      return res.ok ? (data.user ?? null) : null;
    })
    .catch(() => null)
    .then((user) => {
      setState({ status: 'ready', user });
      return user;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** For callers that already have the user (verify-otp returns it), skipping a round trip. */
export function setSessionUser(user: PublicUser | null): void {
  setState({ status: 'ready', user });
}

export async function signOut(): Promise<void> {
  try {
    await fetch('/api/auth/signout', { method: 'POST', credentials: 'same-origin' });
  } finally {
    setState({ status: 'ready', user: null });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (state.status === 'loading') void refreshSession();
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Calls `cb` once the session is known and again whenever the signed-in user
 * changes (sign-in, sign-out, switching accounts). Same role as Supabase's
 * onAuthStateChange. Returns the unsubscribe function.
 */
export function onSessionChange(cb: (user: PublicUser | null) => void): () => void {
  let lastId: string | null | undefined;
  const listener = () => {
    if (state.status !== 'ready') return;
    const id = state.user?.id ?? null;
    if (id === lastId) return;
    lastId = id;
    cb(state.user);
  };
  const unsubscribe = subscribe(listener);
  if (state.status === 'ready') queueMicrotask(listener);
  return unsubscribe;
}

export function useSession(): SessionState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING
  );
}
