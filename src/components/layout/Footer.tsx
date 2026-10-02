import React from 'react';
import Link from 'next/link';
import { Logo } from '../ui/Logo';
import { SITE } from '../../lib/site';

const LINKS = [
  { href: SITE.discord, label: 'Discord' },
  { href: SITE.github, label: 'GitHub' },
  { href: SITE.linkedin, label: 'LinkedIn' },
  { href: SITE.whatsapp, label: 'WhatsApp' },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          <div className="max-w-sm">
            <Logo size="lg" />
            <p className="mt-4 text-sm text-ink-muted leading-relaxed">
              {SITE.name}, {SITE.college}. Daily sessions {SITE.hours}, {SITE.lab}.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-sm">
            <Link href="/apply" className="text-accent font-semibold hover:underline">Apply</Link>
            {LINKS.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="text-ink-muted hover:text-ink transition-colors">
                {l.label}
              </a>
            ))}
            <Link href="/account" className="text-ink-muted hover:text-ink transition-colors">My application</Link>
          </nav>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink-dark">
          <p>© {new Date().getFullYear()} {SITE.shortName}, {SITE.college}</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-ink transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-ink transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
