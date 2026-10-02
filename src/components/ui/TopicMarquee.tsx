import React from 'react';
import { DOMAINS } from '../../lib/site';

// Every topic the tracks actually cover, from DOMAINS, plus the shared
// foundation. Duplicated once so the CSS loop is seamless.
const TOPICS = Array.from(
  new Set(['Ubuntu', 'Shell', 'SSH', 'Git', 'Pull requests', ...DOMAINS.flatMap((d) => d.tags)])
);

/** Scrolling strip of topics. Decorative: the same topics appear in Tracks. */
export function TopicMarquee() {
  return (
    <div className="marquee py-3 overflow-hidden" aria-hidden="true">
      <div className="marquee-track gap-3 py-1">
        {[...TOPICS, ...TOPICS].map((topic, i) => (
          <span
            key={`${topic}-${i}`}
            className={`shrink-0 neo-sm rounded-full px-4 py-1.5 text-sm font-bold ${
              i % 3 === 0 ? 'bg-[var(--pop)] !text-[#0A0A0B]' : i % 3 === 1 ? 'bg-surface text-ink' : 'bg-accent !text-accent-contrast'
            }`}
          >
            <span className="mr-1 opacity-70">#</span>
            {topic}
          </span>
        ))}
      </div>
    </div>
  );
}
