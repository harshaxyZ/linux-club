import React from 'react';
import { cn } from '../../lib/utils';

/** Small uppercase label above a heading. Mono is kept for these accents only. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-xs font-medium uppercase tracking-[0.14em] text-accent', className)}>
      {children}
    </p>
  );
}

interface SectionProps {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  /** Centre the heading block. Default is left-aligned, which scans faster. */
  center?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Consistent section rhythm: spacing, max width and heading scale. */
export function Section({ id, eyebrow, title, intro, center, className, children }: SectionProps) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={cn('py-16 sm:py-24 border-t border-border', className)}>
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
        <div className={cn('max-w-2xl mb-10 sm:mb-14', center && 'mx-auto text-center')}>
          {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
          <h2 id={headingId} className="font-heading font-extrabold text-ink text-3xl sm:text-4xl tracking-tight leading-[1.1]">
            {title}
          </h2>
          {intro && <p className="mt-4 text-base sm:text-lg text-ink-muted leading-relaxed">{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
