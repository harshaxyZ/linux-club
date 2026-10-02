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
        <div className="neo relative overflow-hidden rounded-3xl bg-accent px-6 py-12 sm:px-12 sm:py-16 text-center !text-accent-contrast">
          <div className="relative">
            <WindowBadge summary={win} />
            <h2 id="cta-heading" className="mt-6 font-heading font-extrabold text-4xl sm:text-6xl tracking-tight leading-[1.02]">
              Sign in. Register. Show up daily.
            </h2>
            <p className="mt-4 text-base sm:text-lg font-medium max-w-xl mx-auto">
              {win?.deadline && !closed
                ? `Applications close ${win.deadline} IST.`
                : 'Questions first? Ask the core team on Discord before you apply.'}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <ButtonLink href="/apply" variant="pop" size="lg" className="w-full sm:w-auto">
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
