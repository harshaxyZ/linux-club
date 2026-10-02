import React from 'react';
import { ClipboardCheck, GitPullRequest, Layers, Sprout, Trophy } from 'lucide-react';
import { Section } from '../ui/Section';
import { PopCard } from '../ui/PopCard';
import { SITE } from '../../lib/site';

const TILES = [
  {
    icon: Layers,
    title: 'DSA every day',
    desc: 'Daily problem sets on a defined syllabus, peer and senior mentoring, and internal contests. Solve in any language.',
  },
  {
    icon: GitPullRequest,
    title: 'Open source in public',
    desc: `Git from week two, club projects in a public GitHub org, then upstream work: Hacktoberfest and mentored GSoC proposals.`,
  },
  {
    icon: ClipboardCheck,
    title: 'Fair monthly evaluation',
    desc: 'Published scoring on attendance, tasks, Git activity and initiative, with written feedback and appeal to faculty.',
  },
  {
    icon: Trophy,
    title: 'Hackathon teams',
    desc: 'Trained teams for inter-college and national hackathons. High monthly scorers get priority and project ownership.',
  },
  {
    icon: Sprout,
    title: 'Room for juniors',
    desc: 'A Linux and Git baseline comes first. 1st to 3rd sem start from programming fundamentals, so nobody is left behind.',
  },
];

/** Decorative only; the same facts are in the text next to it. */
function TerminalSnippet() {
  return (
    <div aria-hidden="true" className="rounded-xl border border-border bg-background font-mono text-[13px] leading-6 overflow-hidden">
      <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border">
        <span className="h-2.5 w-2.5 rounded-full bg-ink-dark/40" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-dark/40" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-dark/40" />
        <span className="ml-2 text-xs text-ink-dark">week-1 ~ ubuntu</span>
      </div>
      <pre className="px-4 py-3 text-ink-muted whitespace-pre-wrap">
        <span className="text-accent">$</span> sudo apt update && sudo apt install git{'\n'}
        <span className="text-accent">$</span> ssh-keygen -t ed25519{'\n'}
        <span className="text-accent">$</span> git switch -c my-first-pr{'\n'}
        <span className="text-success">✓</span> <span className="text-ink">first internal PR merged</span>{'\n'}<span className="text-accent">$</span> <span className="caret" />
      </pre>
    </div>
  );
}

export function Highlights() {
  return (
    <Section
      id="about"
      eyebrow="What you do here"
      title="Daily practice. Real pull requests. Monthly accountability."
      intro={`A student-run technical club under the ${SITE.dept}. Daily two-hour sessions, three domain tracks, and every member scored individually each month.`}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <PopCard className="p-6 sm:p-8 md:col-span-2 grid sm:grid-cols-2 gap-6 items-center">
          <div>
            <h3 className="font-heading font-bold text-ink text-xl">Ubuntu-first engineering</h3>
            <p className="mt-3 text-sm sm:text-[15px] text-ink-muted leading-relaxed">
              Ubuntu is the working environment: native, dual-boot or WSL, so nobody has to repartition a
              personal laptop. Shell, permissions, processes and SSH are checked hands-on in the first month.
            </p>
          </div>
          <TerminalSnippet />
        </PopCard>

        {TILES.map(({ icon: Icon, title, desc }) => (
          <PopCard key={title} className="p-6">
            <div className="h-10 w-10 rounded-lg bg-subsurface border border-border flex items-center justify-center text-accent">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-heading font-bold text-ink text-lg">{title}</h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">{desc}</p>
          </PopCard>
        ))}
      </div>
    </Section>
  );
}
