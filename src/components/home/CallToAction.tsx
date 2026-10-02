'use client';

import React from 'react';
import { ArrowRight, MessageSquare } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { useApplicationWindow, WindowBadge } from '../ui/ApplicationWindow';
import { SITE } from '../../lib/site';

export function CallToAction() {
  const win = useApplicationWindow();
  const closed = win?.state === 'closed';

  return (
    <section aria-labelledby="cta-heading" className="py-16 sm:py-24 border-t border-border">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
        <div className="minimal-card relative overflow-hidden rounded-3xl px-6 py-12 sm:px-12 sm:py-16 text-center">
          <div
            aria-hidden="true"
            className="absolute -top-32 left-1/2 -translate-x-1/2 h-64 w-[36rem] rounded-full bg-accent/10 blur-3xl pointer-events-none"
          />
          <div className="relative">
            <WindowBadge summary={win} />
            <h2 id="cta-heading" className="mt-6 font-heading font-extrabold text-ink text-3xl sm:text-5xl tracking-tight leading-[1.08]">
              Sign in. Register. Show up daily.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-xl mx-auto">
              {win?.deadline && !closed
                ? `Applications close ${win.deadline} IST.`
                : 'Questions first? Ask the core team on Discord before you apply.'}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <ButtonLink href="/apply" size="lg" className="w-full sm:w-auto">
                <span>{closed ? 'Check your application' : 'Apply now'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href={SITE.discord} external variant="secondary" size="lg" className="w-full sm:w-auto">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Join Discord</span>
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
