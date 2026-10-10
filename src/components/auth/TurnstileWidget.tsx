'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '../theme/ThemeProvider';

/**
 * Cloudflare Turnstile widget, rendered explicitly.
 *
 * Explicit rendering because the email form mounts after a click (it is not in
 * the initial HTML), and the script is only fetched when the form actually
 * appears, so the landing page never loads a third-party script.
 *
 * The CSP allows https://challenges.cloudflare.com in script-src and frame-src
 * for this (next.config.ts). Tokens are single use and expire after 300 s; the
 * parent bumps `resetKey` after every submission to get a fresh one.
 */

interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'flexible' | 'compact';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
  'timeout-callback'?: () => void;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  reset(widgetId?: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

// The api.js URL must be exactly this one (Cloudflare docs); render=explicit
// stops it from scanning the page for .cf-turnstile elements.
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error('Turnstile loaded without its API'));
    };
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.appendChild(script);
  }).catch((err) => {
    // Let a later mount retry (for example after a flaky network).
    scriptPromise = null;
    throw err;
  });
  return scriptPromise;
}

interface TurnstileWidgetProps {
  siteKey: string;
  action: string;
  /** Called with a fresh token, or null when the token expired or the widget errored. */
  onToken: (token: string | null) => void;
  /** Change this value to discard the current token and run the challenge again. */
  resetKey?: number;
  onLoadError?: () => void;
}

export function TurnstileWidget({ siteKey, action, onToken, resetKey = 0, onLoadError }: TurnstileWidgetProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  // Callbacks live in refs so a parent re-render does not tear the widget down.
  const onTokenRef = useRef(onToken);
  const onLoadErrorRef = useRef(onLoadError);
  useEffect(() => {
    onTokenRef.current = onToken;
    onLoadErrorRef.current = onLoadError;
  });

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !containerRef.current) return;
        widgetIdRef.current = api.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme,
          size: 'flexible',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
          'timeout-callback': () => onTokenRef.current(null),
        });
      })
      .catch(() => {
        if (!cancelled) onLoadErrorRef.current?.();
      });

    return () => {
      cancelled = true;
      const id = widgetIdRef.current;
      widgetIdRef.current = null;
      if (id && window.turnstile) window.turnstile.remove(id);
      onTokenRef.current(null);
    };
  }, [siteKey, action, theme]);

  useEffect(() => {
    if (resetKey === 0) return;
    const id = widgetIdRef.current;
    if (id && window.turnstile) {
      onTokenRef.current(null);
      window.turnstile.reset(id);
    }
  }, [resetKey]);

  return <div ref={containerRef} className="min-h-[65px] w-full" />;
}
