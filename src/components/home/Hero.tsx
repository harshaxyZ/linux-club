'use client';

import React from 'react';
import { ArrowRight, CalendarClock, Clock, MapPin, Users } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { useApplicationWindow, WindowBadge } from '../ui/ApplicationWindow';
import { SITE } from '../../lib/site';

const FACTS = [
  { icon: Clock, label: 'Sessions', value: `Daily, ${SITE.hours}` },
  { icon: MapPin, label: 'Where', value: SITE.lab },
  { icon: Users, label: 'Who', value: 'All branches, 1st to 4th year' },
];

// Exactly four: the .rotator keyframes are written for four words.
const ROTATING = ['Ubuntu Linux', 'daily DSA', 'open source', 'AI agents'];

export function Hero() {
  const win = useApplicationWindow();
  const closed = win?.state === 'closed';

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-dots pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-20 sm:pb-20 grid lg:grid-cols-[1.2fr_0.8fr] gap-14 lg:gap-12 items-center">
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
          <p className="animate-rise [animation-delay:260ms] mt-5 text-sm text-ink-dark">
            Google or an email code. No password, takes one sign-in.
          </p>
        </div>

        <div className="relative animate-rise [animation-delay:200ms] lg:pl-4">
          {/* Decorative stickers; the facts they show are repeated in the card. */}
          <span aria-hidden="true" className="sticker float absolute -top-5 left-2 z-10 px-3 py-1 text-xs [--tilt:-6deg]">
            ubuntu-first
          </span>
          <span
            aria-hidden="true"
            className="float absolute -bottom-5 right-3 z-10 inline-flex items-center rounded-full neo-sm bg-accent !text-accent-contrast px-3 py-1 font-mono text-xs font-bold [--tilt:5deg] [animation-delay:-2.5s]"
          >
            $ git push
          </span>

          <aside aria-label="Registration details" className="minimal-card neo rounded-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="font-heading font-extrabold text-ink text-xl">Recruitment drive</p>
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
                    <p className="text-ink font-bold">{win.deadline} IST</p>
                  </>
                ) : (
                  <p className="text-ink">Applications are open. The deadline is announced on Discord.</p>
                )}
              </div>
            </div>

            <dl className="mt-4 divide-y divide-border">
              {FACTS.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 py-3 text-sm">
                  <Icon className="w-4 h-4 text-ink-dark shrink-0" aria-hidden="true" />
                  <dt className="text-ink-muted w-20 shrink-0">{label}</dt>
                  <dd className="text-ink font-semibold">{value}</dd>
                </div>
              ))}
            </dl>

            <ButtonLink href="/apply" variant="pop" size="md" className="mt-5 w-full">
              <span>{closed ? 'Check your application' : 'Start your application'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ButtonLink>
          </aside>
        </div>
      </div>
    </section>
  );
}
