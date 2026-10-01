'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';
import { deviceHeaders } from '../../lib/device-client';

interface Reviewer {
  email: string;
  source: 'env' | 'table';
  createdAt: string | null;
}

/**
 * Lists everyone with console access and lets a reviewer revoke access they (or
 * another reviewer) granted. ADMIN_EMAILS entries and your own address are shown
 * but cannot be removed here; the API enforces the same rules.
 *
 * `refreshKey` lets the parent reload the list after an invite.
 */
export function ReviewersList({ refreshKey = 0 }: { refreshKey?: number }) {
  const [reviewers, setReviewers] = useState<Reviewer[] | null>(null);
  const [me, setMe] = useState('');
  const [error, setError] = useState('');
  const [busyEmail, setBusyEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // State is only set after the await, so the effect itself never triggers a
    // synchronous re-render.
    fetch('/api/admin/reviewers')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || 'Could not load reviewers.');
          return;
        }
        setError('');
        setReviewers(data.reviewers ?? []);
        setMe(data.me ?? '');
      })
      .catch(() => {
        if (!cancelled) setError('Network error while loading reviewers.');
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const remove = async (email: string) => {
    if (!confirm(`Remove console access for ${email}? They lose access on their next request.`)) return;
    setBusyEmail(email);
    setError('');
    try {
      const res = await fetch('/api/admin/reviewers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...deviceHeaders() },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not remove reviewer.');
        return;
      }
      setReviewers((prev) => (prev ?? []).filter((r) => r.email !== email));
    } catch {
      setError('Network error.');
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <div className="mt-6 pt-4 border-t border-border">
      <h4 className="font-mono text-[10px] uppercase text-ink-muted mb-3">Current reviewers</h4>
      {error && (
        <div role="alert" className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {reviewers === null ? (
        <p className="text-xs font-mono text-ink-muted">Loading…</p>
      ) : (
        <ul className="space-y-2 max-h-56 overflow-y-auto">
          {reviewers.map((r) => {
            const locked = r.source === 'env' || r.email === me;
            return (
              <li key={r.email} className="flex items-center justify-between gap-3 text-xs font-mono">
                <span className="truncate" title={r.email}>
                  {r.email}
                  {r.email === me && <span className="text-ink-muted"> (you)</span>}
                  {r.source === 'env' && <span className="text-ink-muted"> (ADMIN_EMAILS)</span>}
                </span>
                {!locked && (
                  <button
                    type="button"
                    onClick={() => remove(r.email)}
                    disabled={busyEmail === r.email}
                    aria-label={`Remove reviewer ${r.email}`}
                    className="text-accent p-1.5 rounded-lg cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
