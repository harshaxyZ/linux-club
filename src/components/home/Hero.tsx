'use client';

import React from 'react';
import { ArrowRight, CalendarClock, Clock, MapPin, Users } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { Eyebrow } from '../ui/Section';
import { useApplicationWindow, WindowBadge } from '../ui/ApplicationWindow';
import { SITE } from '../../lib/site';

const FACTS = [
  { icon: Clock, label: 'Sessions', value: `Daily, ${SITE.hours}` },
  { icon: MapPin, label: 'Where', value: SITE.lab },
  { icon: Users, label: 'Who', value: 'All branches, 1st to 4th year' },
];

export function Hero() {
  const win = useApplicationWindow();
  const closed = win?.state === 'closed';

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-dots pointer-events-none" aria-hidden="true" />
      <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-16 sm:pt-24 sm:pb-24 grid lg:grid-cols-[1.15fr_0.85fr] gap-12 lg:gap-16 items-center">
        <div className="animate-rise">
          <Eyebrow className="mb-5">{SITE.name} · DBIT</Eyebrow>
          <h1 className="font-heading font-extrabold text-ink text-[2.6rem] leading-[1.04] sm:text-6xl lg:text-[4.25rem] tracking-tight">
            Engineering beyond
            <br className="hidden sm:block" /> the <span className="text-accent">classroom.</span>
          </h1>
          <p className="mt-6 text-lg text-ink-muted leading-relaxed max-w-xl">
            Ubuntu Linux, daily DSA practice and real open-source contributions. Mentored by a
            10-member core team and evaluated every month.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <ButtonLink href="/apply" size="lg">
              <span>{closed ? 'Check your application' : 'Apply now'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/#process" variant="secondary" size="lg">
              How selection works
            </ButtonLink>
          </div>
          <p className="mt-5 text-sm text-ink-dark">Sign in with Google or an email code. No password to remember.</p>
        </div>

        <aside
          aria-label="Registration details"
          className="minimal-card rounded-2xl p-6 sm:p-7 animate-rise [animation-delay:120ms]"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-heading font-bold text-ink text-lg">Recruitment drive</p>
            <WindowBadge summary={win} />
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-subsurface border border-border p-4">
            <CalendarClock className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm">
              {closed ? (
                <p className="text-ink">Registration is closed. Follow the Discord for the next drive.</p>
              ) : win?.deadline ? (
                <>
                  <p className="text-ink-muted">Applications close</p>
                  <p className="text-ink font-semibold">{win.deadline} IST</p>
                </>
              ) : (
                <p className="text-ink">Applications are open. The deadline is announced on Discord.</p>
              )}
            </div>
          </div>

          <dl className="mt-5 divide-y divide-border">
            {FACTS.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 py-3 text-sm">
                <Icon className="w-4 h-4 text-ink-dark shrink-0" aria-hidden="true" />
                <dt className="text-ink-muted w-20 shrink-0">{label}</dt>
                <dd className="text-ink font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 pt-4 border-t border-border text-xs text-ink-dark leading-relaxed">
            Register, take the screening test, interview if required, then the first monthly
            evaluation confirms membership.
          </p>
        </aside>
      </div>
    </section>
  );
}
