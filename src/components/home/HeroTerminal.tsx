'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DOMAINS, SITE } from '../../lib/site';

type Line = { kind: 'in' | 'out' | 'ok' | 'err'; text: string };

const PROMPT = 'you@ossc:~$';

const NEOFETCH = [
  '   ___  ____ ____   ____    OSSC @ DBIT',
  '  / _ \\/ ___/ ___| / ___|   ----------------',
  ' | | | \\___ \\___ \\| |       OS: Ubuntu (WSL ok)',
  ' | |_| |___) |__) | |___    Tracks: 3',
  '  \\___/|____/____/ \\____|   Mentors: 10',
  `                            Sessions: ${SITE.hours}`,
];

/** Pure command handler: returns output lines, or an action for the caller. */
function run(raw: string): { lines: Line[]; action?: 'clear' | 'apply' } {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return { lines: [] };
  switch (cmd) {
    case 'help':
      return {
        lines: [
          { kind: 'out', text: 'commands: whoami  tracks  schedule  neofetch  apply  clear' },
        ],
      };
    case 'whoami':
      return { lines: [{ kind: 'out', text: 'a future OSSC member (probably)' }] };
    case 'tracks':
    case 'ls tracks':
      return { lines: DOMAINS.map((d) => ({ kind: 'out' as const, text: `${d.num}  ${d.title}` })) };
    case 'schedule':
    case 'date':
      return { lines: [{ kind: 'out', text: `daily, ${SITE.hours}, ${SITE.lab}` }] };
    case 'neofetch':
      return { lines: NEOFETCH.map((text) => ({ kind: 'ok' as const, text })) };
    case 'clear':
      return { lines: [], action: 'clear' };
    case 'apply':
    case './apply':
    case 'sudo apply':
      return { lines: [{ kind: 'ok', text: 'opening the application form...' }], action: 'apply' };
    case 'sudo rm -rf /':
      return { lines: [{ kind: 'err', text: 'nice try. permission denied.' }] };
    case 'exit':
      return { lines: [{ kind: 'out', text: 'you can check out any time you like...' }] };
    default:
      return { lines: [{ kind: 'err', text: `${cmd.split(' ')[0]}: command not found. try "help"` }] };
  }
}

// Played once on load, then the terminal waits for the visitor.
const DEMO = ['neofetch', 'tracks', 'help'];

const COLORS: Record<Line['kind'], string> = {
  in: 'text-[#E8EAED]',
  out: 'text-[#BDC1C6]',
  ok: 'text-[#D4FF3A]',
  err: 'text-[#FB7185]',
};

/**
 * Interactive hero terminal. Type commands; the card tilts toward the pointer.
 * The tilt writes CSS variables directly (no re-render) and is skipped for
 * touch and reduced motion; the demo is skipped under reduced motion too.
 * Output is plain text rendered by React, so typed input is never HTML.
 */
export function HeroTerminal() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [lines, setLines] = useState<Line[]>([{ kind: 'out', text: 'welcome! type "help" to look around.' }]);
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);

  const exec = useCallback(
    (raw: string) => {
      const { lines: out, action } = run(raw);
      if (action === 'clear') {
        setLines([]);
        return;
      }
      setLines((prev): Line[] => [...prev, { kind: 'in' as const, text: `${PROMPT} ${raw}` }, ...out].slice(-40));
      if (action === 'apply') window.setTimeout(() => router.push('/apply'), 600);
    },
    [router]
  );

  // Demo: type a few commands until the visitor takes over.
  useEffect(() => {
    if (touched) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    const timers: number[] = [];
    let t = 900;
    for (const cmd of DEMO) {
      for (let i = 1; i <= cmd.length; i++) {
        timers.push(window.setTimeout(() => !cancelled && setValue(cmd.slice(0, i)), (t += 90)));
      }
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          exec(cmd);
          setValue('');
        }, (t += 450))
      );
      t += 1600;
    }
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [touched, exec]);

  // Keep the newest output in view.
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  // Tilt toward the pointer.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (r.width * 1.2)));
      const ny = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / (r.height * 1.2)));
      el.style.setProperty('--rx', `${(-ny * 6).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * 8).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${((nx + 1) * 50).toFixed(1)}%`);
      el.style.setProperty('--gy', `${((ny + 1) * 50).toFixed(1)}%`);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const takeOver = () => {
    if (!touched) {
      setTouched(true);
      setValue('');
    }
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = value.slice(0, 80);
      if (raw.trim()) setHistory((h) => [raw, ...h].slice(0, 20));
      setCursor(-1);
      exec(raw);
      setValue('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(cursor + 1, history.length - 1);
      if (next >= 0) {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = cursor - 1;
      setCursor(next);
      setValue(next >= 0 ? history[next] : '');
    }
  };

  return (
    <div className="hero-term-wrap">
      <div ref={cardRef} className="hero-term neo rounded-2xl bg-[#1B1C1E] overflow-hidden" onClick={takeOver}>
        <div className="hero-term-shine" aria-hidden="true" />
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" aria-hidden="true" />
          <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
          <span className="h-3 w-3 rounded-full bg-[#28C840]" aria-hidden="true" />
          <span className="ml-2 font-mono text-xs text-[#9AA0A6]">ossc - bash</span>
          {!touched && (
            <span className="ml-auto sticker px-2.5 py-0.5 text-[11px]">click to try it</span>
          )}
        </div>

        <div ref={bodyRef} className="h-[300px] overflow-y-auto px-4 py-3 font-mono text-[13px] leading-6" aria-live="polite">
          {lines.map((l, i) => (
            <pre key={i} className={`whitespace-pre-wrap break-words ${COLORS[l.kind]}`}>{l.text}</pre>
          ))}
          <label className="flex items-center gap-2 text-[#E8EAED]">
            <span className="text-[#FB7185] shrink-0">{PROMPT}</span>
            <span className="sr-only">Terminal command</span>
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => {
                setTouched(true);
                setValue(e.target.value);
              }}
              onFocus={() => setTouched(true)}
              onKeyDown={onKeyDown}
              maxLength={80}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              className="terminal-input flex-1 min-w-0 bg-transparent border-0 p-0 font-mono text-[13px] text-[#E8EAED] caret-[#D4FF3A] focus:outline-none"
            />
          </label>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Try a command">
        {['neofetch', 'tracks', 'schedule', 'apply'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setTouched(true);
              exec(c);
            }}
            className="neo-sm neo-press rounded-full bg-surface text-ink px-3 py-1 font-mono text-xs font-bold cursor-pointer"
          >
            $ {c}
          </button>
        ))}
      </div>
    </div>
  );
}
