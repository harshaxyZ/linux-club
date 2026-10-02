import React from 'react';
import { Section } from '../ui/Section';

const STEPS = [
  {
    title: 'Register',
    desc: 'Sign in with Google or an email code and fill in the form. You join the WhatsApp group straight after.',
  },
  {
    title: 'Screening test',
    desc: 'Semester-wise: programming fundamentals for 1st to 3rd sem, DSA, DBMS and networks for 5th to 7th sem.',
  },
  {
    title: 'Interview',
    desc: 'Where required, a short interview after the test.',
  },
  {
    title: 'Provisional member',
    desc: 'You start the first month with everyone else: Ubuntu, Git, and your first pull request.',
  },
  {
    title: 'Confirmed on merit',
    desc: 'The first monthly evaluation confirms around 20 to 25 members. Scoring continues every month.',
  },
];

export function Process() {
  return (
    <Section
      id="process"
      eyebrow="How selection works"
      title="From registration to confirmed member"
      intro="One application per student, open to every branch. The decision reaches you by email."
    >
      <ol className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-0">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative md:pr-6">
            {/* Connector line between steps on desktop. */}
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="hidden md:block absolute top-[18px] left-11 right-2 border-t-2 border-dashed border-borderHover" />
            )}
            <div className="flex md:block items-start gap-4">
              <span className="relative z-10 shrink-0 h-9 w-9 rounded-full neo-sm bg-[var(--pop)] !text-[#0A0A0B] text-sm font-extrabold flex items-center justify-center">
                {i + 1}
              </span>
              <div className="md:mt-5">
                <h3 className="font-heading font-bold text-ink text-base">{step.title}</h3>
                <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">{step.desc}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
