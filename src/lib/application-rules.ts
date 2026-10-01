/**
 * Rules for what an applicant may do with their own application.
 *
 * A reviewer's decision is final for the drive: resubmitting the form used to
 * overwrite the row with `status: 'pending'`, so a rejected (or accepted)
 * applicant could silently undo the decision by saving the form again.
 */

export const DECIDED_STATUSES = ['accepted', 'rejected'] as const;

export function isDecided(status: string | null | undefined): boolean {
  return (DECIDED_STATUSES as readonly string[]).includes(String(status ?? ''));
}

/** Whether an applicant may still edit an existing application. */
export function canApplicantEdit(status: string | null | undefined): boolean {
  return !isDecided(status);
}
