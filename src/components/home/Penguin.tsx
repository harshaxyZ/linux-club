import React from 'react';

/**
 * Hero illustration: a penguin (our own drawing in the spirit of Tux, the Linux
 * mascot originally drawn by Larry Ewing with The GIMP) typing on a laptop,
 * with a floating terminal and stickers. Pure SVG + CSS animation (.tux-* in
 * globals.css), no images or libraries, and all motion stops under
 * prefers-reduced-motion. Decorative: the facts it hints at are in the text.
 */
export function Penguin({ className = '' }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[280px] sm:max-w-[360px] lg:max-w-[440px] ${className}`} aria-hidden="true">
      {/* Sticker-style backdrop so the black penguin reads on both themes. */}
      <div className="absolute inset-[6%] rounded-full bg-[var(--pop)] neo" />

      {/* Floating terminal window. */}
      <div className="tux-float absolute -top-2 -right-2 sm:right-0 z-20 w-[52%] rounded-xl neo bg-[#1B1C1E] p-2.5 sm:p-3 [--tilt:4deg]">
        <div className="flex gap-1 mb-2">
          <span className="h-2 w-2 rounded-full bg-[#FF5F57]" />
          <span className="h-2 w-2 rounded-full bg-[#FEBC2E]" />
          <span className="h-2 w-2 rounded-full bg-[#28C840]" />
        </div>
        <div className="font-mono text-[9px] sm:text-[11px] leading-relaxed text-[#E8EAED] space-y-0.5">
          <p className="tux-type [--d:0s]"><span className="text-[#FB7185]">$</span> git commit -m &quot;fix&quot;</p>
          <p className="tux-type [--d:1.2s]"><span className="text-[#FB7185]">$</span> git push</p>
          <p className="tux-type [--d:2.4s] text-[#81C995]">PR #42 merged</p>
        </div>
      </div>

      <span className="sticker tux-float absolute top-[14%] -left-2 z-20 px-3 py-1 text-xs [--tilt:-8deg] [animation-delay:-1.5s]">
        ubuntu-first
      </span>
      <span className="tux-float absolute bottom-[10%] -right-1 z-20 inline-flex items-center rounded-full neo-sm bg-accent-fill text-white px-3 py-1 text-xs font-bold [--tilt:6deg] [animation-delay:-3s]">
        +1 PR
      </span>

      <svg viewBox="0 0 400 400" className="relative z-10 w-full h-auto tux-bob">
        {/* Ground shadow */}
        <ellipse cx="200" cy="362" rx="120" ry="12" fill="#0A0A0B" opacity="0.18" />

        {/* Feet */}
        <ellipse cx="158" cy="350" rx="34" ry="14" fill="#F5A800" stroke="#0A0A0B" strokeWidth="4" />
        <ellipse cx="242" cy="350" rx="34" ry="14" fill="#F5A800" stroke="#0A0A0B" strokeWidth="4" />

        {/* Body and belly */}
        <path
          d="M200 70c-52 0-82 42-82 96 0 22 4 40-10 64-14 24-22 50-22 76 0 34 46 50 114 50s114-16 114-50c0-26-8-52-22-76-14-24-10-42-10-64 0-54-30-96-82-96z"
          fill="#1A1A1A"
          stroke="#0A0A0B"
          strokeWidth="4"
        />
        <path
          d="M200 160c-36 0-60 34-66 74-6 40 10 96 66 96s72-56 66-96c-6-40-30-74-66-74z"
          fill="#FAFAF7"
        />

        {/* Eyes (blink together) */}
        <g className="tux-blink">
          <ellipse cx="176" cy="128" rx="17" ry="22" fill="#FFFFFF" stroke="#0A0A0B" strokeWidth="3" />
          <ellipse cx="224" cy="128" rx="17" ry="22" fill="#FFFFFF" stroke="#0A0A0B" strokeWidth="3" />
          <circle cx="181" cy="134" r="8" fill="#0A0A0B" />
          <circle cx="219" cy="134" r="8" fill="#0A0A0B" />
          <circle cx="184" cy="130" r="2.5" fill="#FFFFFF" />
          <circle cx="222" cy="130" r="2.5" fill="#FFFFFF" />
        </g>

        {/* Beak */}
        <path d="M172 162c8-12 48-12 56 0 4 7-12 18-28 18s-32-11-28-18z" fill="#F5A800" stroke="#0A0A0B" strokeWidth="3.5" />
        <path d="M178 170c10 6 34 6 44 0" fill="none" stroke="#0A0A0B" strokeWidth="2.5" strokeLinecap="round" />

        {/* Laptop, back facing us, sitting on the penguin's lap */}
        <g>
          <rect x="112" y="236" width="176" height="110" rx="12" fill="#3C4043" stroke="#0A0A0B" strokeWidth="4" />
          <rect x="104" y="340" width="192" height="12" rx="6" fill="#5F6368" stroke="#0A0A0B" strokeWidth="4" />
          {/* Laptop sticker: OSSC brackets in crimson */}
          <circle cx="200" cy="290" r="24" fill="#E11D48" stroke="#0A0A0B" strokeWidth="3" />
          <text x="200" y="298" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="800" fontSize="22" fill="#FFFFFF">
            {'{}'}
          </text>
          {/* Screen glow over the top edge */}
          <rect x="124" y="231" width="152" height="6" rx="3" fill="#D4FF3A" opacity="0.9" />
        </g>

        {/* Flippers resting on the laptop, tapping alternately */}
        <path className="tux-type-l" d="M124 180c-26 10-40 40-34 64 4 14 22 6 34-6z" fill="#1A1A1A" stroke="#0A0A0B" strokeWidth="4" />
        <path className="tux-type-r" d="M276 180c26 10 40 40 34 64-4 14-22 6-34-6z" fill="#1A1A1A" stroke="#0A0A0B" strokeWidth="4" />

        {/* Sparkles */}
        <path className="tux-twinkle" d="M74 96l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#E11D48" />
        <path className="tux-twinkle [animation-delay:-1s]" d="M330 300l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#0A0A0B" />
      </svg>
    </div>
  );
}
