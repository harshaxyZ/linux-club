'use client';

import React from 'react';
import { ArrowRight, Clock, MapPin, Users } from 'lucide-react';
import { Penguin } from './Penguin';
import { ButtonLink } from '../ui/Button';
import { useApplicationWindow, WindowBadge } from '../ui/ApplicationWindow';
import { SITE } from '../../lib/site';

const FACTS = [
  { icon: Clock, label: 'Sessions', value: 'Daily, 4-6 PM' },
  { icon: MapPin, label: 'Where', value: 'Lab A-306 / A-228' },
  { icon: Users, label: 'Who', value: 'All branches, 1st-4th year' },
];

// Exactly four: the .rotator keyframes are written for four words.
const ROTATING = ['Ubuntu Linux', 'daily DSA', 'open source', 'AI agents'];

export function Hero() {
  const win = useApplicationWindow();
  const closed = win?.state === 'closed';

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-dots pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-20 sm:pb-20 grid lg:grid-cols-[1.2fr_0.8fr] gap-10 lg:gap-12 items-center">
        <div>
          <div className="animate-rise flex flex-wrap items-center gap-3">
            <span className="sticker px-3 py-1 text-xs uppercase tracking-wide">
              {closed ? 'Next drive soon' : 'Recruitment is live'}
            </span>
            <span className="text-sm font-medium text-ink-muted">{SITE.name} · DBIT</span>
          </div>

          <h1 className="animate-rise [animation-delay:60ms] mt-7 font-heading font-extrabold text-ink text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-7xl tracking-tight">
            Engineering beyond the <span className="mark">classroom</span>
          </h1>

          <p className="animate-rise [animation-delay:120ms] mt-7 text-xl sm:text-2xl font-heading font-bold text-ink">
            Daily sessions in{' '}
            <span className="squiggle inline-block" aria-hidden="true"><span className="rotator text-accent">
              <span className="rotator-track">
                {[...ROTATING, ROTATING[0]].map((w, i) => (
                  <span key={i}>{w}</span>
                ))}
              </span>
            </span></span>
            <span className="sr-only">{ROTATING.join(', ')}</span>
          </p>
          <p className="animate-rise [animation-delay:160ms] mt-4 text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
            Mentored by a 10-member core team. Real pull requests, not slides. A fair score every month.
          </p>

          <div className="animate-rise [animation-delay:220ms] mt-9 flex flex-col sm:flex-row gap-4">
            <ButtonLink href="/apply" size="lg" className="w-full sm:w-auto">
              <span>{closed ? 'Check your application' : 'Apply now'}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/#process" variant="secondary" size="lg" className="w-full sm:w-auto">
              How it works
            </ButtonLink>
          </div>
          <div className="animate-rise [animation-delay:260ms] mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
            <WindowBadge summary={win} />
            <span className="text-sm text-ink-muted">
              {closed
                ? 'Follow the Discord for the next drive.'
                : win?.deadline
                  ? <>Closes <strong className="text-ink">{win.deadline} IST</strong></>
                  : 'Deadline announced on Discord.'}
            </span>
          </div>
          <ul className="animate-rise [animation-delay:300ms] mt-4 flex flex-wrap gap-2" aria-label="Session details">
            {FACTS.map(({ icon: Icon, label, value }) => (
              <li key={label} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-ink">
                <Icon className="w-4 h-4 text-accent" aria-hidden="true" />
                <span className="sr-only">{label}: </span>
                {value}
              </li>
            ))}
          </ul>
        </div>

        {/* Penguin first on mobile, right column on desktop. */}
        <div className="order-first lg:order-none animate-rise [animation-delay:120ms]">
          <Penguin />
        </div>
      </div>
    </section>
  );
}
