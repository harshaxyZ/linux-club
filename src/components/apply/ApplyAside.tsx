'use client';

import React from 'react';
import { CalendarClock, MessageSquare } from 'lucide-react';
import { useApplicationWindow, WindowBadge } from '../ui/ApplicationWindow';
import { SITE } from '../../lib/site';

const NEXT_STEPS = [
  'Screening test, by semester',
  'Interview, where required',
  'First month as a provisional member',
  'Monthly evaluation confirms membership',
];

/** Side panel on the apply page: deadline, what happens next, and where to ask. */
export function ApplyAside() {
  const win = useApplicationWindow();

  return (
    <aside aria-label="About this application" className="lg:sticky lg:top-24 space-y-4">
      <div className="minimal-card rounded-2xl p-5">
        <WindowBadge summary={win} />
        {win?.deadline && win.state !== 'closed' && (
          <p className="mt-4 flex items-start gap-2.5 text-sm">
            <CalendarClock className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <span className="text-ink-muted">Closes </span>
              <span className="text-ink font-semibold">{win.deadline} IST</span>
            </span>
          </p>
        )}
        <p className="mt-4 text-sm text-ink-muted leading-relaxed">
          One application per student. You can update it until a reviewer has made a decision.
        </p>
      </div>

      <div className="minimal-card rounded-2xl p-5">
        <h2 className="font-heading font-bold text-ink text-base">After you submit</h2>
        <ol className="mt-4 space-y-3">
          {NEXT_STEPS.map((step, i) => (
            <li key={step} className="flex items-start gap-3 text-sm text-ink-muted">
              <span className="shrink-0 h-6 w-6 rounded-full border border-border bg-subsurface text-xs font-semibold text-ink flex items-center justify-center">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 pt-4 border-t border-border text-sm text-ink-muted">
          Announcements go to the WhatsApp group, and the decision reaches you by email.
        </p>
      </div>

      <a
        href={SITE.discord}
        target="_blank"
        rel="noreferrer"
        className="minimal-card card-hover rounded-2xl p-5 flex items-center gap-3 text-sm"
      >
        <MessageSquare className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
        <span>
          <span className="block text-ink font-semibold">Questions?</span>
          <span className="text-ink-muted">Ask the core team on Discord.</span>
        </span>
      </a>
    </aside>
  );
}
