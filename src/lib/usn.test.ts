import { describe, expect, it } from 'vitest';
import {
  allowedAdmissionYears,
  branchFromUsn,
  effectiveEntry,
  expectedAdmissionYear,
  needsRegistrationNumber,
  usnPrefix,
  validateRegistrationNumber,
  validateUsn,
} from './usn';
import { storedIdLabel, studentIdLabel } from './form-options';

// September 2026: academic year 2026-27 has started.
const SEPT_2026 = new Date(2026, 8, 15);
// March 2027: still academic year 2026-27.
const MARCH_2027 = new Date(2027, 2, 1);

describe('expectedAdmissionYear', () => {
  it('maps academic years to admission years after July', () => {
    expect(expectedAdmissionYear('1st', SEPT_2026)).toBe(26);
    expect(expectedAdmissionYear('2nd', SEPT_2026)).toBe(25);
    expect(expectedAdmissionYear('4th', SEPT_2026)).toBe(23);
  });

  it('uses the previous calendar year before July', () => {
    expect(expectedAdmissionYear('4th', MARCH_2027)).toBe(23);
  });

  it('returns null for an unknown year', () => {
    expect(expectedAdmissionYear('5th', SEPT_2026)).toBeNull();
  });
});

describe('allowedAdmissionYears', () => {
  it('allows the expected year and repeaters for regular entry', () => {
    expect(allowedAdmissionYears('3rd', 'regular', SEPT_2026).sort()).toEqual([23, 24]);
    expect(allowedAdmissionYears('2nd', 'regular', SEPT_2026).sort()).toEqual([24, 25]);
  });

  it('shifts lateral entry one year later', () => {
    expect(allowedAdmissionYears('3rd', 'lateral', SEPT_2026).sort()).toEqual([24, 25]);
    expect(allowedAdmissionYears('4th', 'lateral', SEPT_2026).sort()).toEqual([23, 24]);
  });
});

describe('validateUsn', () => {
  it('accepts a well-formed DBIT USN', () => {
    expect(validateUsn('1db23cs001', '4th', 'CSE', 'regular', SEPT_2026)).toEqual({ ok: true, usn: '1DB23CS001' });
  });

  it('strips spaces and punctuation', () => {
    expect(validateUsn(' 1DB-23 CS 001 ', '4th', 'CSE', 'regular', SEPT_2026)).toMatchObject({ ok: true });
  });

  it('rejects the wrong length', () => {
    const r = validateUsn('1DB23CS01', '4th', 'CSE', 'regular', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('rejects another college', () => {
    const r = validateUsn('1RV23CS001', '4th', 'CSE', 'regular', SEPT_2026);
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.error).toContain('1DB');
  });

  it('rejects an admission year that does not match the academic year', () => {
    const r = validateUsn('1DB25CS001', '4th', 'CSE', 'regular', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('rejects a branch code that does not match the branch', () => {
    const r = validateUsn('1DB23EC001', '4th', 'CSE', 'regular', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('accepts any listed code for a branch with several', () => {
    expect(validateUsn('1DB23CI001', '4th', 'AI ML', 'regular', SEPT_2026).ok).toBe(true);
    expect(validateUsn('1DB23AI001', '4th', 'AI ML', 'regular', SEPT_2026).ok).toBe(true);
  });

  // Regression: a diploma 5th-sem student (3rd year, joined 2025) carries
  // 1DB25 and a 7th-sem one (4th year, joined 2024) carries 1DB24. The old
  // check only knew the regular years and refused both.
  it('accepts lateral-entry USNs for 3rd and 4th year', () => {
    expect(validateUsn('1DB25CS400', '3rd', 'CSE', 'lateral', SEPT_2026).ok).toBe(true);
    expect(validateUsn('1DB24CS400', '4th', 'CSE', 'lateral', SEPT_2026).ok).toBe(true);
  });

  it('keeps the regular year check for regular entry', () => {
    expect(validateUsn('1DB25CS400', '3rd', 'CSE', 'regular', SEPT_2026).ok).toBe(false);
  });

  it('points a mismatched year at the entry type choice', () => {
    const r = validateUsn('1DB25CS400', '3rd', 'CSE', 'regular', SEPT_2026);
    if (!r.ok) expect(r.error).toContain('lateral entry');
  });
});

describe('needsRegistrationNumber', () => {
  // Regression: diploma students in 3rd sem (2nd year) have no USN yet, but
  // the form forced every 2nd year to type one.
  it('asks lateral-entry 2nd years for a registration number', () => {
    expect(needsRegistrationNumber('2nd', 'lateral')).toBe(true);
    expect(studentIdLabel('2nd', 'lateral')).toBe('Registration Number');
    expect(usnPrefix('2nd', 'lateral', SEPT_2026)).toBe('');
  });

  it('still asks regular 2nd years and lateral seniors for a USN', () => {
    expect(needsRegistrationNumber('2nd', 'regular')).toBe(false);
    expect(needsRegistrationNumber('3rd', 'lateral')).toBe(false);
    expect(needsRegistrationNumber('4th', 'lateral')).toBe(false);
  });

  it('always asks first years for a registration number', () => {
    expect(needsRegistrationNumber('1st', 'regular')).toBe(true);
    expect(effectiveEntry('1st', 'lateral')).toBe('regular');
  });
});

describe('storedIdLabel', () => {
  it('labels by value, since the entry type is not stored', () => {
    expect(storedIdLabel('2nd', 'REG2026001')).toBe('Registration Number');
    expect(storedIdLabel('2nd', '1DB25CS001')).toBe('USN');
    expect(storedIdLabel('1st', '1DB26CS001')).toBe('Registration Number');
  });
});

describe('validateRegistrationNumber', () => {
  it('bounds length', () => {
    expect(validateRegistrationNumber('abc').ok).toBe(false);
    expect(validateRegistrationNumber('A'.repeat(21)).ok).toBe(false);
    expect(validateRegistrationNumber('reg-2026/001')).toEqual({ ok: true, usn: 'REG2026001' });
  });
});

describe('helpers', () => {
  it('derives the branch from a partial USN', () => {
    expect(branchFromUsn('1db23is')).toBe('ISE');
    expect(branchFromUsn('1db23')).toBeNull();
  });

  it('has no prefix for first years', () => {
    expect(usnPrefix('1st', 'regular', SEPT_2026)).toBe('');
    expect(usnPrefix('3rd', 'regular', SEPT_2026)).toBe('1DB24');
  });

  it('locks the lateral-entry prefix one year later', () => {
    expect(usnPrefix('3rd', 'lateral', SEPT_2026)).toBe('1DB25');
    expect(usnPrefix('4th', 'lateral', SEPT_2026)).toBe('1DB24');
  });
});
