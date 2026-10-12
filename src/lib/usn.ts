/**
 * VTU USN validation.
 *
 * Structure (10 characters): region digit + 2-letter college code + 2-digit
 * admission year + 2-letter branch code + 3-digit serial, e.g. 1DB23CS001.
 * VTU regions are 1 Bangalore, 2 Belagavi, 3 Kalaburagi, 4 Mysuru; DBIT is 1DB.
 *
 * First years are not checked against this: VTU allots the USN after admission
 * formalities, so they give the college registration number instead. The same
 * goes for diploma lateral-entry students in 2nd year, who join in the 3rd
 * semester before their USN is allotted.
 */

export const USN_LENGTH = 10;
export const USN_COLLEGE_CODE = '1DB';
export const USN_PATTERN = /^[1-4][A-Z]{2}\d{2}[A-Z]{2}\d{3}$/;

/**
 * Branch code to form branch. This direction is the source of truth so a code
 * can be resolved back to a branch, which is what lets the form fill the branch
 * from a typed USN. Every code therefore maps to exactly one branch.
 *
 * DBIT uses CI for CSE (AI and Machine Learning). The remaining specialisation
 * codes are listed with the variants VTU colleges are known to use, since DBIT's
 * exact codes for AI & DS and IoT are not published anywhere authoritative.
 */
export const USN_CODE_TO_BRANCH: Record<string, string> = {
  CS: 'CSE',
  IS: 'ISE',
  EC: 'ECE',
  EE: 'EEE',
  ME: 'MECHANICAL',
  CV: 'CIVIL',
  CI: 'AI ML',
  AI: 'AI ML',
  AD: 'AI DS',
  DS: 'AI DS',
  AT: 'AI DS',
  CY: 'IOT',
  IC: 'IOT',
};

/** Branch to the codes accepted for it, first entry used in hints and examples. */
export const BRANCH_USN_CODES: Record<string, string[]> = Object.entries(USN_CODE_TO_BRANCH).reduce<
  Record<string, string[]>
>((acc, [code, branch]) => {
  acc[branch] = [...(acc[branch] ?? []), code];
  return acc;
}, {});

/** The branch a USN branch code belongs to, or null when the code is unknown. */
export function branchFromUsnCode(code: string): string | null {
  return USN_CODE_TO_BRANCH[code.toUpperCase()] ?? null;
}

/** The branch implied by a full or partial USN, or null if it cannot be read. */
export function branchFromUsn(usn: string): string | null {
  const clean = normalizeUsn(usn);
  if (clean.length < 7) return null;
  return branchFromUsnCode(clean.slice(5, 7));
}

/** Uppercases and drops anything that cannot appear in a USN. */
export function normalizeUsn(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * The admission year that a given academic year implies, as a 2-digit number.
 * The academic year is taken to start in July, so in September 2026 a 4th year
 * was admitted in 2023 (`23`), a 3rd year in 2024, a 2nd year in 2025.
 */
export function expectedAdmissionYear(academicYear: string, now = new Date()): number | null {
  const index = ['1st', '2nd', '3rd', '4th'].indexOf(academicYear);
  if (index === -1) return null;
  const academicStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return (academicStart - index) % 100;
}

/**
 * How the student entered the programme. Diploma holders join directly in the
 * 2nd year (lateral entry), so their USN carries the year they joined, one
 * later than their regular classmates: in 2026-27 a regular 3rd year is 1DB24,
 * a lateral-entry 3rd year is 1DB25.
 */
export const ENTRY_TYPES = ['regular', 'lateral'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export function isEntryType(value: unknown): value is EntryType {
  return (ENTRY_TYPES as readonly unknown[]).includes(value);
}

/** Lateral entry starts in 2nd year, so it does not apply to first years. */
export function effectiveEntry(academicYear: string, entry: EntryType): EntryType {
  return academicYear === '1st' ? 'regular' : entry;
}

/**
 * True when the applicant has no USN yet and gives a registration number:
 * first years, and lateral-entry 2nd years, who are allotted their USN by VTU
 * only after joining in the 3rd semester.
 */
export function needsRegistrationNumber(academicYear: string, entry: EntryType = 'regular'): boolean {
  return academicYear === '1st' || (academicYear === '2nd' && entry === 'lateral');
}

/** The admission year a USN for this academic year and entry type carries. */
export function usnAdmissionYear(
  academicYear: string,
  entry: EntryType = 'regular',
  now = new Date()
): number | null {
  const expected = expectedAdmissionYear(academicYear, now);
  if (expected === null) return null;
  return effectiveEntry(academicYear, entry) === 'lateral' ? (expected + 1) % 100 : expected;
}

/**
 * Admission years accepted for an academic year: the one the entry type
 * implies, plus one year older for students repeating a year.
 */
export function allowedAdmissionYears(
  academicYear: string,
  entry: EntryType = 'regular',
  now = new Date()
): number[] {
  const year = usnAdmissionYear(academicYear, entry, now);
  if (year === null) return [];
  return [...new Set([year, (year + 99) % 100])];
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Characters the student types after the locked prefix: branch code + serial. */
export const USN_SUFFIX_LENGTH = 5;

/**
 * The fixed leading part of a USN for an academic year and entry type, e.g.
 * `1DB23` for a regular 4th year in 2026-27, `1DB24` for a lateral-entry one.
 * Empty when a registration number is asked for instead, or for an unknown year.
 *
 * Shown as a locked prefix in the form so a student cannot mistype the college
 * code or the admission year, which are both implied by what they selected.
 */
export function usnPrefix(academicYear: string, entry: EntryType = 'regular', now = new Date()): string {
  if (needsRegistrationNumber(academicYear, entry)) return '';
  const year = usnAdmissionYear(academicYear, entry, now);
  if (year === null) return '';
  return `${USN_COLLEGE_CODE}${pad2(year)}`;
}

/** Example USN for the selected year, entry type and branch, used in hints and errors. */
export function usnExample(
  academicYear: string,
  course: string,
  entry: EntryType = 'regular',
  now = new Date()
): string {
  const year = usnAdmissionYear(academicYear, entry, now);
  const code = BRANCH_USN_CODES[course]?.[0] ?? 'CS';
  return `${USN_COLLEGE_CODE}${year === null ? 'YY' : pad2(year)}${code}001`;
}

export type UsnCheck = { ok: true; usn: string } | { ok: false; error: string };

/**
 * Validates a USN against the structure, the college code, the admission year
 * implied by the academic year and entry type, and the selected branch.
 */
export function validateUsn(
  rawUsn: string,
  academicYear: string,
  course: string,
  entry: EntryType = 'regular',
  now = new Date()
): UsnCheck {
  const usn = normalizeUsn(rawUsn);
  const example = usnExample(academicYear, course, entry, now);

  if (usn.length !== USN_LENGTH) {
    return {
      ok: false,
      error: `USN must be exactly ${USN_LENGTH} characters, like ${example}. You entered ${usn.length}.`,
    };
  }
  if (!USN_PATTERN.test(usn)) {
    return {
      ok: false,
      error: `USN format looks wrong. Expected college code, 2-digit admission year, 2-letter branch code and 3 digits, like ${example}.`,
    };
  }
  if (!usn.startsWith(USN_COLLEGE_CODE)) {
    return {
      ok: false,
      error: `USN should start with ${USN_COLLEGE_CODE} for this college. Yours starts with ${usn.slice(0, 3)}.`,
    };
  }

  const admissionYear = Number.parseInt(usn.slice(3, 5), 10);
  const allowed = allowedAdmissionYears(academicYear, entry, now);
  if (allowed.length > 0 && !allowed.includes(admissionYear)) {
    const expected = usnAdmissionYear(academicYear, entry, now);
    const who = effectiveEntry(academicYear, entry) === 'lateral' ? 'diploma lateral-entry ' : '';
    // The most common cause is a diploma student who left the entry type on
    // regular (or the reverse), so point at that choice as well as the year.
    const hint = academicYear === '1st' ? 'Check the academic year you selected.' : 'Check the academic year and how you joined (regular or diploma lateral entry).';
    return {
      ok: false,
      error: `A ${who}${academicYear} year USN normally starts ${USN_COLLEGE_CODE}${pad2(expected ?? 0)}. Yours says ${usn.slice(0, 5)}. ${hint}`,
    };
  }

  const branchCode = usn.slice(5, 7);
  const expectedCodes = BRANCH_USN_CODES[course];
  if (expectedCodes && !expectedCodes.includes(branchCode)) {
    return {
      ok: false,
      error: `USN branch code ${branchCode} does not match ${course} (expected ${expectedCodes.join(' or ')}). Check the branch you selected.`,
    };
  }

  return { ok: true, usn };
}

/**
 * First-year registration number: college-issued, no published format, so this
 * only guards length and character set.
 */
export function validateRegistrationNumber(raw: string): UsnCheck {
  const value = normalizeUsn(raw);
  if (value.length < 4 || value.length > 20) {
    return { ok: false, error: 'Registration number must be 4 to 20 letters or digits.' };
  }
  return { ok: true, usn: value };
}
