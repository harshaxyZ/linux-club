import { describe, expect, it } from 'vitest';
import { CLOSING_SOON_MS, formatDeadline, summarizeWindow } from './application-window';

const NOW = new Date('2026-10-02T06:30:00Z'); // 12:00 IST

describe('summarizeWindow', () => {
  it('is open with no deadline', () => {
    expect(summarizeWindow({ applicationsOpen: true, closesAt: null }, NOW)).toEqual({
      state: 'open',
      label: 'Applications open',
      deadline: null,
    });
  });

  it('shows the deadline when it is far away', () => {
    const s = summarizeWindow({ applicationsOpen: true, closesAt: '2026-10-15T18:29:00Z' }, NOW);
    expect(s.state).toBe('open');
    expect(s.deadline).toBe(formatDeadline('2026-10-15T18:29:00Z'));
  });

  it('switches to closing soon inside the threshold', () => {
    const soon = new Date(NOW.getTime() + CLOSING_SOON_MS - 1000).toISOString();
    expect(summarizeWindow({ applicationsOpen: true, closesAt: soon }, NOW).state).toBe('closing-soon');
  });

  it('is closed when the toggle is off or the deadline passed', () => {
    expect(summarizeWindow({ applicationsOpen: false, closesAt: null }, NOW).state).toBe('closed');
    expect(summarizeWindow({ applicationsOpen: true, closesAt: '2026-10-01T00:00:00Z' }, NOW).state).toBe('closed');
  });
});

describe('formatDeadline', () => {
  it('formats in IST regardless of device timezone', () => {
    // 18:29 UTC is 23:59 IST on the same day.
    const text = formatDeadline('2026-10-15T18:29:00Z')!;
    expect(text).toMatch(/15 Oct 2026/);
    expect(text).toMatch(/11:59/);
  });

  it('rejects garbage', () => {
    expect(formatDeadline('not a date')).toBeNull();
  });
});
