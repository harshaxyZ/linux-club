'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Logo } from '../ui/Logo';
import { ArrowRight, Sun, Moon } from 'lucide-react';
import { useTheme } from '../theme/ThemeProvider';
import { buttonClasses } from '../ui/Button';

const NAV = [
  { href: '/#tracks', label: 'Tracks' },
  { href: '/#process', label: 'How it works' },
  { href: '/#first-month', label: 'First month' },
  { href: '/#faq', label: 'FAQ' },
];

export function Header({ showNav = true }: { showNav?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // The theme is only known on the client; render a neutral icon until then
  // so server and client markup match.
  useEffect(() => {
    setMounted(true);
  }, []);

  const label = mounted && theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';

  return (
    <header className="site-header sticky top-0 z-50 backdrop-blur-xl border-b">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center rounded-lg" aria-label="OSSC home">
          <Logo />
        </Link>

        {showNav && (
          <nav aria-label="Main" className="hidden md:flex items-center gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-2 rounded-lg text-sm font-medium text-ink-muted hover:text-ink hover:bg-subsurface transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={label}
            title={label}
            className="h-9 w-9 rounded-lg border border-border bg-surface hover:bg-subsurface text-ink-muted hover:text-ink transition-colors flex items-center justify-center cursor-pointer"
          >
            {mounted && theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <Link href="/apply" className={buttonClasses('primary', 'sm')}>
            <span>Apply</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
