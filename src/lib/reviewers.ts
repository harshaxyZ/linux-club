/**
 * Rules for removing reviewer (admin console) access.
 *
 * Returns an error message when the removal must be refused, or null when it may
 * go ahead. Kept pure so the rules are testable without a database.
 */
export function reviewerRemovalError({
  target,
  actor,
  envAdmins,
}: {
  target: string;
  actor: string;
  envAdmins: string[];
}): string | null {
  const t = target.trim().toLowerCase();
  const a = actor.trim().toLowerCase();
  if (!t) return 'Valid email required.';
  // Removing yourself is the quickest way to lock the console out entirely.
  if (t === a) return 'You cannot remove your own access. Ask another reviewer.';
  // ADMIN_EMAILS is the break-glass list. Deleting the row would not revoke it,
  // so refuse rather than pretend the removal worked.
  if (envAdmins.map((e) => e.trim().toLowerCase()).includes(t)) {
    return `${t} is listed in ADMIN_EMAILS. Remove it from the deployment's environment variables instead.`;
  }
  return null;
}
