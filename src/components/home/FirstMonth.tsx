import React from 'react';
import { Section } from '../ui/Section';
import { PopCard } from '../ui/PopCard';

const WEEKS = [
  {
    week: 'Week 1',
    title: 'Orientation, Ubuntu and the shell',
    desc: 'WSL or Ubuntu setup, filesystem, core commands, permissions, processes, shell basics and SSH keys.',
  },
  {
    week: 'Week 2',
    title: 'Git, GitHub and your first PR',
    desc: 'Branches, commits, merges and pull requests. Every member lands a first internal PR and sets up a GitHub profile.',
  },
  {
    week: 'Week 3',
    title: 'Open source and track kickoff',
    desc: 'Licences, issues and reading unfamiliar codebases. A practical Unix check, then domain tracks begin.',
  },
  {
    week: 'Week 4',
    title: 'Track work and evaluation one',
    desc: 'Full DSA, AI or systems work and the first internal contest, then the first monthly evaluation.',
  },
];

export function FirstMonth() {
  return (
    <Section
      id="first-month"
      eyebrow="Your first month"
      title="What the first four weeks look like"
      intro="Induction starts on day one. After that, every member is scored monthly on attendance, tasks, technical progress, Git activity, initiative and collaboration."
    >
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {WEEKS.map((w) => (
          <PopCard as="li" key={w.week} className="p-6">
            <p className="font-mono text-xs font-medium text-accent">{w.week}</p>
            <h3 className="mt-3 font-heading font-bold text-ink text-base leading-snug">{w.title}</h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">{w.desc}</p>
          </PopCard>
        ))}
      </ol>
    </Section>
  );
}
