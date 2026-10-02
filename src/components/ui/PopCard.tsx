import React from 'react';
import { cn } from '../../lib/utils';

/**
 * Card that stays calm until hovered, then lifts onto a hard accent shadow
 * (.pop-card in globals.css). Pure CSS, so it works in server components.
 */
export function PopCard({
  as: Tag = 'article',
  className,
  children,
}: {
  as?: 'article' | 'div' | 'li';
  className?: string;
  children: React.ReactNode;
}) {
  return <Tag className={cn('minimal-card pop-card rounded-2xl', className)}>{children}</Tag>;
}
