import React from 'react';
import Link from 'next/link';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent hover:bg-accent-hover !text-accent-contrast shadow-[0_8px_24px_-10px_var(--accent-glow)]',
  secondary: 'bg-surface hover:bg-subsurface text-ink border border-border hover:border-borderHover',
  ghost: 'text-ink-muted hover:text-ink hover:bg-subsurface',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl',
};

/** Shared button look, so every call to action on the site matches. */
export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string): string {
  return cn(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-colors',
    'disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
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
