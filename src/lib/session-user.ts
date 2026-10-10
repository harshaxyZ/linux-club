/**
 * The only user fields the browser receives (GET /api/auth/session). The raw
 * Supabase user carries identities and app_metadata with provider details,
 * which the client never needs.
 */
export interface PublicUser {
  id: string;
  email: string | null;
  name: string | null;
}

interface UserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

export function toPublicUser(user: UserLike): PublicUser {
  const meta = user.user_metadata ?? {};
  const rawName = meta.full_name ?? meta.name;
  const name = typeof rawName === 'string' && rawName.trim() ? rawName.trim().slice(0, 100) : null;
  return { id: user.id, email: user.email ?? null, name };
}
