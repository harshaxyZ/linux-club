import type { AdminFilters, ApplicationStatus } from './admin-filters';

/**
 * Which applications an export covers. `current` uses the tracker's filters as
 * they are; a status picks only that status; `all` drops the status filter.
 * Year, branch, section, search and sort always carry over from the tracker.
 */
export type ExportScope = 'current' | 'all' | ApplicationStatus;

export function exportScopeFilters(filters: AdminFilters, scope: ExportScope): AdminFilters {
  if (scope === 'current') return filters;
  return { ...filters, status: scope === 'all' ? 'All' : scope };
}
