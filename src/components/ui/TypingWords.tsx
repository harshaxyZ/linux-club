'use client';

import React, { useEffect, useState } from 'react';

const TYPE_MS = 85;
const DELETE_MS = 45;
const HOLD_MS = 1600;

/**
 * Types each word, holds it, deletes it, then types the next. Screen readers
 * get the full list once (sr-only) instead of a constantly changing string.
 * Under prefers-reduced-motion it shows the first word without animating.
 */
export function TypingWords({ words, className = '' }: { words: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(words[0] ?? '');
  const [deleting, setDeleting] = useState(false);
  const [animate, setAnimate] = useState(false);

  // Decide once on mount; the first paint matches the server (full first word).
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(() => setAnimate(!reduce), HOLD_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!animate) return;
    const word = words[index % words.length];
    let delay: number;
    let next: () => void;

    if (!deleting && text === word) {
      delay = HOLD_MS;
      next = () => setDeleting(true);
    } else if (deleting && text === '') {
      delay = 250;
      next = () => {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      };
    } else if (deleting) {
      delay = DELETE_MS;
      next = () => setText(word.slice(0, text.length - 1));
    } else {
      delay = TYPE_MS;
      next = () => setText(word.slice(0, text.length + 1));
    }

    const id = window.setTimeout(next, delay);
    return () => window.clearTimeout(id);
  }, [animate, deleting, index, text, words]);

  return (
    <>
      <span aria-hidden="true" className={className}>
        {text}
        <span className="type-caret" />
      </span>
      <span className="sr-only">{words.join(', ')}</span>
    </>
  );
}
