import { describe, expect, it } from 'vitest';
import { SITE } from './site';
import { decisionEmailHtml, decisionSubject, SCREENING_TEST } from './email-decision';

describe('acceptance email', () => {
  const html = decisionEmailHtml('accepted', 'Asha Rao');

  it('says the application is approved and the applicant may sit the test', () => {
    expect(html).toContain('Your application has been approved');
    expect(html).toContain('eligible to write the screening test');
  });

  it('carries the test date, time and venue', () => {
    expect(html).toContain(SCREENING_TEST.date);
    expect(html).toContain(SCREENING_TEST.time);
    expect(html).toContain(SCREENING_TEST.venue);
    expect(decisionSubject('accepted')).toContain('7 December');
  });

  it('points to the WhatsApp group for the syllabus', () => {
    expect(html).toContain('syllabus will be shared shortly in the WhatsApp group');
    expect(html).toContain(`href="${SITE.whatsapp}"`);
  });

  it('escapes the applicant name', () => {
    const evil = decisionEmailHtml('accepted', '<script>x</script> Doe');
    expect(evil).not.toContain('<script>x</script>');
  });
});
