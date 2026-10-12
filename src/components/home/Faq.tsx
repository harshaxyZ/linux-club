import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Section } from '../ui/Section';
import { SITE } from '../../lib/site';

// Every answer restates a rule the app or the club already has; nothing here
// is a new promise. Keep it in sync with the Terms page and the apply route.
const FAQS = [
  {
    q: 'Who can apply?',
    a: 'Any DBIT student, from every branch and 1st to 4th year. First years, and diploma lateral-entry students in 2nd year, give their college registration number because the USN is allotted later.',
  },
  {
    q: 'What is on the screening test?',
    a: 'It depends on your semester: programming fundamentals for 1st to 3rd sem, and DSA, DBMS and networks for 5th to 7th sem.',
  },
  {
    q: 'Do I need a laptop with Linux?',
    a: 'Bring a laptop if you have one. Ubuntu is the working environment and the team helps you set it up natively, as a dual-boot or through WSL in the first week, so you do not have to repartition anything.',
  },
  {
    q: 'When and where are sessions?',
    a: `Daily on working days, ${SITE.hours}, in ${SITE.lab}.`,
  },
  {
    q: 'What happens after I submit?',
    a: 'You are taken to the WhatsApp group for announcements. The core team reviews applications after the registration drive, and the decision reaches you by email.',
  },
  {
    q: 'Can I edit or withdraw my application?',
    a: 'You can update it until a reviewer has made a decision. You can withdraw at any time from the My application page, which deletes it.',
  },
  {
    q: 'How are members evaluated?',
    a: 'Every month, on attendance, tasks, technical progress, Git activity, initiative and collaboration, with written feedback and appeal to faculty. The first evaluation turns provisional membership into confirmed.',
  },
];

export function Faq() {
  return (
    <Section id="faq" eyebrow="Questions" title="Before you apply">
      <div className="max-w-3xl space-y-3">
        {FAQS.map((item) => (
          <details key={item.q} className="faq-item group minimal-card rounded-xl px-5">
            <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="font-heading font-semibold text-ink text-base">{item.q}</span>
              <ChevronDown
                className="w-5 h-5 text-ink-dark shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-5 pr-8 text-sm sm:text-[15px] text-ink-muted leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm text-ink-muted">
        Something else?{' '}
        <a href={SITE.discord} target="_blank" rel="noreferrer" className="text-accent font-medium hover:underline">
          Ask on Discord
        </a>
        .
      </p>
    </Section>
  );
}
