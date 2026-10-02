import React from 'react';
import { Binary, Cpu, Server } from 'lucide-react';
import { Section } from '../ui/Section';
import { PopCard } from '../ui/PopCard';
import { DOMAINS } from '../../lib/site';

const ICONS = [Binary, Cpu, Server];
// Core-team mentors per track, in DOMAINS order.
const MENTORS = [3, 3, 4];

export function Tracks() {
  return (
    <Section
      id="tracks"
      eyebrow="Three tracks"
      title="Pick where you want to go deep"
      intro="You are placed in a track after recruitment, based on interest and aptitude. Everyone shares the Linux and Git foundation first."
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {DOMAINS.map((track, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <PopCard key={track.num} className="p-6 sm:p-7 flex flex-col">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs text-ink-dark">
                  {track.num} · {MENTORS[i]} mentors
                </span>
              </div>
              <h3 className="mt-5 font-heading font-bold text-ink text-xl">{track.title}</h3>
              <p className="mt-3 text-sm text-ink-muted leading-relaxed flex-1">{track.desc}</p>
              <ul className="mt-6 flex flex-wrap gap-2" aria-label={`${track.title} topics`}>
                {track.tags.map((tag) => (
                  <li key={tag} className="px-2.5 py-1 rounded-md bg-subsurface border border-border text-xs text-ink-muted">
                    {tag}
                  </li>
                ))}
              </ul>
            </PopCard>
          );
        })}
      </div>
    </Section>
  );
}
