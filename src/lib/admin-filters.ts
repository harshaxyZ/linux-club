/**
 * Filters for the admin applicant list and its exports.
 *
 * Parsed in one pure function so the route and the tests agree on what is
 * accepted. Anything unknown falls back to "no filter" instead of being passed
 * to PostgREST, because these values come straight from the query string.
 */

import { COURSES } from './form-options';

export const APPLICATION_STATUSES = ['pending', 'under_review', 'accepted', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const ADMIN_YEARS = ['1st', '2nd', '3rd', '4th'] as const;

/** Branch filter value for rows whose branch is not one of COURSES ("Other" on the form). */
export const OTHER_BRANCH = 'Others';

export const SORTS = ['newest', 'oldest', 'name'] as const;
export type Sort = (typeof SORTS)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  under_review: 'In Review',
  accepted: 'Accepted',
  rejected: 'Rejected',
};

export interface AdminFilters {
  search: string;
  year: string;
  status: string;
  branch: string;
  section: string;
  sort: Sort;
}

export const DEFAULT_FILTERS: AdminFilters = {
  search: '',
  year: 'All',
  status: 'All',
  branch: 'All',
  section: '',
  sort: 'newest',
};

const oneOf = (value: string | null, allowed: readonly string[]) =>
  value !== null && allowed.includes(value) ? value : 'All';

/** Sections are short codes like `A` or `B2`; anything else is dropped. */
export function normalizeSection(value: string | null | undefined): string {
  const s = String(value ?? '').trim().toUpperCase();
  return /^[A-Z0-9]{1,5}$/.test(s) ? s : '';
}

export function parseAdminFilters(params: URLSearchParams): AdminFilters {
  const sort = params.get('sort');
  return {
    search: params.get('search')?.trim() ?? '',
    year: oneOf(params.get('year'), ADMIN_YEARS),
    status: oneOf(params.get('status'), APPLICATION_STATUSES),
    branch: oneOf(params.get('branch'), [...COURSES, OTHER_BRANCH]),
    section: normalizeSection(params.get('section')),
    sort: (SORTS as readonly string[]).includes(sort ?? '') ? (sort as Sort) : 'newest',
  };
}

/** Query string for a filter set; defaults are omitted to keep URLs short. */
export function filtersToParams(filters: AdminFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.year !== 'All') params.set('year', filters.year);
  if (filters.status !== 'All') params.set('status', filters.status);
  if (filters.branch !== 'All') params.set('branch', filters.branch);
  if (filters.section) params.set('section', filters.section);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  return params;
}

/**
 * PostgREST list for `course not in (...)`. Values are quoted because some
 * contain spaces ("AI ML"); they come from the fixed COURSES list, never from
 * user input.
 */
export function knownCoursesList(): string {
  return `(${COURSES.map((c) => `"${c}"`).join(',')})`;
}

/** Short human labels for the active filters, for the export menu and file names. */
export function describeFilters(filters: AdminFilters): string[] {
  return [
    filters.year !== 'All' ? `${filters.year} year` : null,
    filters.branch !== 'All' ? filters.branch : null,
    filters.section ? `Sec ${filters.section}` : null,
    filters.status !== 'All' ? STATUS_LABELS[filters.status as ApplicationStatus] ?? filters.status : null,
    filters.search ? `"${filters.search}"` : null,
  ].filter((v): v is string => Boolean(v));
}

export function hasActiveFilters(filters: AdminFilters): boolean {
  return describeFilters(filters).length > 0 || filters.sort !== DEFAULT_FILTERS.sort;
}
