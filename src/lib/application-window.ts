/**
 * Human-readable state of the application window, shown on the landing page
 * and the apply page. Pure so it can be tested without a browser.
 */
export interface PublicWindow {
  applicationsOpen: boolean;
  closesAt: string | null;
  closedMessage?: string | null;
}

export type WindowState = 'open' | 'closing-soon' | 'closed';

export interface WindowSummary {
  state: WindowState;
  label: string;
  /** Deadline in IST, e.g. "15 Oct 2026, 11:59 pm", or null when there is none. */
  deadline: string | null;
}

/** Under this much time left, the badge switches to "closing soon". */
export const CLOSING_SOON_MS = 72 * 60 * 60 * 1000;

export function formatDeadline(iso: string): string | null {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return null;
  // The club and its applicants are in India; show their wall-clock time
  // regardless of the visitor's device timezone.
  return when.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

export function summarizeWindow(win: PublicWindow, now = new Date()): WindowSummary {
  const deadline = win.closesAt ? formatDeadline(win.closesAt) : null;
  const msLeft = win.closesAt ? new Date(win.closesAt).getTime() - now.getTime() : Infinity;

  // The API already folds the deadline into applicationsOpen; the extra time
  // check covers a page left open past the deadline.
  if (!win.applicationsOpen || msLeft <= 0) {
    return { state: 'closed', label: 'Applications closed', deadline: null };
  }
  if (msLeft < CLOSING_SOON_MS) {
    return { state: 'closing-soon', label: 'Closing soon', deadline };
  }
  return { state: 'open', label: 'Applications open', deadline };
}
