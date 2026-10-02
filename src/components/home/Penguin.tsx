import React from 'react';

/**
 * Hero illustration: a penguin (our own drawing in the spirit of Tux, the Linux
 * mascot originally drawn by Larry Ewing with The GIMP) typing on a laptop
 * with an Ubuntu sticker, plus a floating terminal and stickers. Shaded with
 * SVG gradients for depth. Pure SVG + CSS animation (.tux-* in globals.css), no
 * images or libraries; all motion stops under prefers-reduced-motion.
 * Decorative: the facts it hints at are in the text.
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
        <defs>
          {/* Black plumage: lit from the top left, falling off to near-black. */}
          <radialGradient id="tux-body" cx="38%" cy="22%" r="85%">
            <stop offset="0%" stopColor="#4A4D52" />
            <stop offset="45%" stopColor="#1E1F22" />
            <stop offset="100%" stopColor="#08090A" />
          </radialGradient>
          {/* Belly: warm white, shaded towards the sides. */}
          <radialGradient id="tux-belly" cx="46%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#ECEAE3" />
            <stop offset="100%" stopColor="#C9C6BC" />
          </radialGradient>
          <linearGradient id="tux-orange" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFD15C" />
            <stop offset="55%" stopColor="#F5A800" />
            <stop offset="100%" stopColor="#C97A00" />
          </linearGradient>
          <radialGradient id="tux-eye" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#D9DCE0" />
          </radialGradient>
          <radialGradient id="tux-pupil" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#3B2A1A" />
            <stop offset="100%" stopColor="#050505" />
          </radialGradient>
          <linearGradient id="tux-laptop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5F6368" />
            <stop offset="100%" stopColor="#2E3134" />
          </linearGradient>
          <linearGradient id="tux-flipper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3A3C40" />
            <stop offset="100%" stopColor="#0A0B0C" />
          </linearGradient>
        </defs>

        {/* Soft ground shadow */}
        <ellipse cx="200" cy="362" rx="124" ry="13" fill="#000000" opacity="0.22" />

        {/* Feet */}
        <ellipse cx="156" cy="350" rx="36" ry="14" fill="url(#tux-orange)" stroke="#6B4300" strokeWidth="2" />
        <ellipse cx="244" cy="350" rx="36" ry="14" fill="url(#tux-orange)" stroke="#6B4300" strokeWidth="2" />
        <path d="M134 352c6 3 14 4 22 3M222 352c6 3 14 4 22 3" stroke="#9A6200" strokeWidth="2" fill="none" strokeLinecap="round" />

        {/* Body */}
        <path
          d="M200 66c-54 0-84 44-84 100 0 22 4 40-10 64-14 24-22 50-22 76 0 34 46 52 116 52s116-18 116-52c0-26-8-52-22-76-14-24-10-42-10-64 0-56-30-100-84-100z"
          fill="url(#tux-body)"
          stroke="#000000"
          strokeWidth="2.5"
        />
        {/* Glossy highlight on the head */}
        <ellipse cx="170" cy="96" rx="34" ry="18" fill="#FFFFFF" opacity="0.12" transform="rotate(-24 170 96)" />

        {/* Belly */}
        <path d="M200 156c-38 0-62 36-68 78-6 42 10 98 68 98s74-56 68-98c-6-42-30-78-68-78z" fill="url(#tux-belly)" />

        {/* Eye patches (lighter feathers around the eyes, like Tux) */}
        <ellipse cx="176" cy="128" rx="21" ry="26" fill="url(#tux-belly)" opacity="0.9" />
        <ellipse cx="224" cy="128" rx="21" ry="26" fill="url(#tux-belly)" opacity="0.9" />

        {/* Eyes (blink together) */}
        <g className="tux-blink">
          <ellipse cx="177" cy="128" rx="14" ry="19" fill="url(#tux-eye)" stroke="#1A1A1A" strokeWidth="1.5" />
          <ellipse cx="223" cy="128" rx="14" ry="19" fill="url(#tux-eye)" stroke="#1A1A1A" strokeWidth="1.5" />
          <circle cx="182" cy="134" r="7.5" fill="url(#tux-pupil)" />
          <circle cx="218" cy="134" r="7.5" fill="url(#tux-pupil)" />
          <circle cx="185" cy="130" r="2.6" fill="#FFFFFF" />
          <circle cx="221" cy="130" r="2.6" fill="#FFFFFF" />
          <circle cx="180" cy="137" r="1.1" fill="#FFFFFF" opacity="0.7" />
          <circle cx="216" cy="137" r="1.1" fill="#FFFFFF" opacity="0.7" />
        </g>

        {/* Beak: upper and lower mandible, shaded */}
        <path d="M170 160c10-14 50-14 60 0 2 4-6 9-30 10-24-1-32-6-30-10z" fill="url(#tux-orange)" stroke="#6B4300" strokeWidth="2" />
        <path d="M176 168c6 10 42 10 48 0-6 8-42 8-48 0z" fill="#E09200" stroke="#6B4300" strokeWidth="1.5" />
        <ellipse cx="188" cy="157" rx="9" ry="3" fill="#FFFFFF" opacity="0.45" />

        {/* Laptop, back facing us, on the penguin's lap */}
        <g>
          <rect x="112" y="236" width="176" height="110" rx="12" fill="url(#tux-laptop)" stroke="#000000" strokeWidth="2.5" />
          <rect x="118" y="240" width="164" height="10" rx="5" fill="#FFFFFF" opacity="0.08" />
          <rect x="104" y="340" width="192" height="12" rx="6" fill="#80868B" stroke="#000000" strokeWidth="2.5" />
          {/* Screen glow over the top edge */}
          <rect x="124" y="231" width="152" height="6" rx="3" fill="#D4FF3A" opacity="0.9" />

          {/* Ubuntu sticker on the lid. Ubuntu and the Circle of Friends are
              trademarks of Canonical Ltd. */}
          <g transform="translate(200 291)">
            <circle r="27" fill="#FFFFFF" />
            <circle r="24" fill="#E95420" />
            <circle r="11.5" fill="none" stroke="#FFFFFF" strokeWidth="4.5" />
            {[0, 120, 240].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x = Math.cos(rad) * 15.5;
              const y = Math.sin(rad) * 15.5;
              return (
                <g key={deg}>
                  <circle cx={x} cy={y} r="6.8" fill="#E95420" />
                  <circle cx={x} cy={y} r="4.4" fill="#FFFFFF" />
                </g>
              );
            })}
          </g>
        </g>

        {/* Flippers resting on the laptop, tapping alternately */}
        <path className="tux-type-l" d="M124 180c-26 10-40 40-34 64 4 14 22 6 34-6z" fill="url(#tux-flipper)" stroke="#000000" strokeWidth="2.5" />
        <path className="tux-type-r" d="M276 180c26 10 40 40 34 64-4 14-22 6-34-6z" fill="url(#tux-flipper)" stroke="#000000" strokeWidth="2.5" />

        {/* Sparkles */}
        <path className="tux-twinkle" d="M74 96l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#E11D48" />
        <path className="tux-twinkle [animation-delay:-1s]" d="M330 300l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#0A0A0B" />
      </svg>
    </div>
  );
}
