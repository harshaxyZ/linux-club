import { describe, expect, it } from 'vitest';
import {
  allowedAdmissionYears,
  branchFromUsn,
  expectedAdmissionYear,
  usnPrefix,
  validateRegistrationNumber,
  validateUsn,
} from './usn';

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
  it('allows repeaters, and lateral entry for 2nd year only', () => {
    expect(allowedAdmissionYears('3rd', SEPT_2026).sort()).toEqual([23, 24]);
    expect(allowedAdmissionYears('2nd', SEPT_2026).sort()).toEqual([24, 25, 26]);
  });
});

describe('validateUsn', () => {
  it('accepts a well-formed DBIT USN', () => {
    expect(validateUsn('1db23cs001', '4th', 'CSE', SEPT_2026)).toEqual({ ok: true, usn: '1DB23CS001' });
  });

  it('strips spaces and punctuation', () => {
    expect(validateUsn(' 1DB-23 CS 001 ', '4th', 'CSE', SEPT_2026)).toMatchObject({ ok: true });
  });

  it('rejects the wrong length', () => {
    const r = validateUsn('1DB23CS01', '4th', 'CSE', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('rejects another college', () => {
    const r = validateUsn('1RV23CS001', '4th', 'CSE', SEPT_2026);
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.error).toContain('1DB');
  });

  it('rejects an admission year that does not match the academic year', () => {
    const r = validateUsn('1DB25CS001', '4th', 'CSE', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('rejects a branch code that does not match the branch', () => {
    const r = validateUsn('1DB23EC001', '4th', 'CSE', SEPT_2026);
    expect(r.ok).toBe(false);
  });

  it('accepts any listed code for a branch with several', () => {
    expect(validateUsn('1DB23CI001', '4th', 'AI ML', SEPT_2026).ok).toBe(true);
    expect(validateUsn('1DB23AI001', '4th', 'AI ML', SEPT_2026).ok).toBe(true);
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
    expect(usnPrefix('1st', SEPT_2026)).toBe('');
    expect(usnPrefix('3rd', SEPT_2026)).toBe('1DB24');
  });
});
