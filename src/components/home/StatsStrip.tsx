import React from 'react';

// Only figures the club already publishes (About, Tracks, Roadmap copy).
const STATS = [
  { value: '3', label: 'domain tracks', tone: 'bg-[var(--pop)] !text-[#0A0A0B]' },
  { value: '10', label: 'core-team mentors', tone: 'bg-surface text-ink' },
  { value: '2 h', label: 'every working day', tone: 'bg-accent !text-accent-contrast' },
  { value: '~20-25', label: 'members confirmed per drive', tone: 'bg-surface text-ink' },
];

export function StatsStrip() {
  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {STATS.map((s, i) => (
          <div
            key={s.label}
            className={`neo rounded-2xl p-5 sm:p-6 ${s.tone} ${i % 2 ? 'md:rotate-[0.8deg]' : 'md:-rotate-[0.8deg]'}`}
          >
            <dt className="sr-only">{s.label}</dt>
            <dd>
              <span className="block font-heading font-extrabold text-4xl sm:text-5xl tracking-tight">{s.value}</span>
              <span className="mt-1 block text-sm font-semibold">{s.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
