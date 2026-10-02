'use client';

import React, { useEffect, useState } from 'react';
import { summarizeWindow, type PublicWindow, type WindowSummary } from '../../lib/application-window';
import { cn } from '../../lib/utils';

/**
 * Reads the public application window once. Returns null while loading or if
 * the request fails, so callers can render a neutral fallback instead of a
 * wrong "open" or "closed".
 */
export function useApplicationWindow(): WindowSummary | null {
  const [summary, setSummary] = useState<WindowSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicWindow | null) => {
        if (!cancelled && data) setSummary(summarizeWindow(data));
      })
      .catch(() => {
        /* Leave the neutral fallback in place. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return summary;
}

const DOT: Record<WindowSummary['state'], string> = {
  open: 'bg-success',
  'closing-soon': 'bg-amber-500',
  closed: 'bg-ink-dark',
};

/** Live status pill: "Applications open", "Closing soon" or "Applications closed". */
export function WindowBadge({ summary, className }: { summary: WindowSummary | null; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink',
        className
      )}
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {summary && summary.state !== 'closed' && (
          <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping', DOT[summary.state])} />
        )}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', summary ? DOT[summary.state] : 'bg-ink-dark')} />
      </span>
      {summary ? summary.label : 'Checking registration status'}
    </span>
  );
}
