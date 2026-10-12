import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  describeFilters,
  filtersToParams,
  knownCoursesList,
  normalizeSection,
  parseAdminFilters,
} from './admin-filters';
import { exportScopeFilters } from './export-scope';
import { exportFilename } from './export';

describe('parseAdminFilters', () => {
  it('reads every supported filter', () => {
    const f = parseAdminFilters(
      new URLSearchParams('year=3rd&status=accepted&branch=AI+ML&section=b&sort=name&search=ravi')
    );
    expect(f).toEqual({ search: 'ravi', year: '3rd', status: 'accepted', branch: 'AI ML', section: 'B', sort: 'name' });
  });

  it('drops unknown values instead of passing them to the query', () => {
    const f = parseAdminFilters(
      new URLSearchParams('year=9th&status=hacked&branch=CSE),id.eq.1&section=A,B&sort=drop')
    );
    expect(f).toEqual(DEFAULT_FILTERS);
  });

  it('round-trips through filtersToParams', () => {
    const f = { ...DEFAULT_FILTERS, year: '2nd', branch: 'Others', section: 'C', sort: 'oldest' as const };
    expect(parseAdminFilters(filtersToParams(f))).toEqual(f);
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('');
  });
});

describe('normalizeSection', () => {
  it('uppercases short codes and rejects the rest', () => {
    expect(normalizeSection(' a ')).toBe('A');
    expect(normalizeSection('A-1')).toBe('');
    expect(normalizeSection('TOOLONG')).toBe('');
  });
});

describe('knownCoursesList', () => {
  it('quotes branches with spaces for PostgREST in()', () => {
    expect(knownCoursesList()).toContain('"AI ML"');
    expect(knownCoursesList().startsWith('(')).toBe(true);
  });
});

describe('exportScopeFilters', () => {
  const base = { ...DEFAULT_FILTERS, year: '1st', branch: 'CSE', status: 'pending' };

  it('keeps the tracker filters for the current scope', () => {
    expect(exportScopeFilters(base, 'current')).toBe(base);
  });

  it('overrides only the status for a status scope', () => {
    expect(exportScopeFilters(base, 'accepted')).toEqual({ ...base, status: 'accepted' });
    expect(exportScopeFilters(base, 'all')).toEqual({ ...base, status: 'All' });
  });

  it('names the file after the scoped filters', () => {
    const name = exportFilename('csv', exportScopeFilters(base, 'rejected'));
    expect(name).toMatch(/_1st-year_CSE_rejected\.csv$/);
    expect(describeFilters(exportScopeFilters(base, 'rejected'))).toEqual(['1st year', 'CSE', 'Rejected']);
  });
});
