import React from 'react';
import Link from 'next/link';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'pop' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

// Neo variants carry a 2px ink border and a hard shadow (see .neo-press in
// globals.css), so every button is clearly visible on both themes, including
// the secondary one that used to vanish on the near-black page.
const VARIANTS: Record<Variant, string> = {
  primary: 'neo neo-press bg-accent hover:bg-accent-hover !text-accent-contrast',
  secondary: 'neo neo-press bg-surface hover:bg-subsurface text-ink',
  pop: 'neo neo-press bg-[var(--pop)] !text-[#0A0A0B]',
  ghost: 'text-ink-muted hover:text-ink hover:bg-subsurface transition-colors',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2 rounded-xl',
};

/** Shared button look, so every call to action on the site matches. */
export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string): string {
  return cn(
    'group inline-flex items-center justify-center font-bold whitespace-nowrap select-none',
    'disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
    // The trailing icon (arrow) nudges forward on hover.
    '[&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg:last-child]:translate-x-0.5',
    VARIANTS[variant],
    SIZES[size],
    className
  );
}

interface ButtonLinkProps {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
  /** Opens in a new tab with rel="noreferrer". Used for Discord, GitHub, etc. */
  external?: boolean;
}

export function ButtonLink({ href, variant, size, className, children, external }: ButtonLinkProps) {
  const classes = buttonClasses(variant, size, className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
