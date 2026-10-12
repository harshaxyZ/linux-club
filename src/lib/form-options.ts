/** Options shared by the apply form and the /api/apply validator. */

import { USN_PATTERN, needsRegistrationNumber, type EntryType } from './usn';

export const YEARS = ['1st', '2nd', '3rd', '4th'] as const;
export type Year = (typeof YEARS)[number];

export const COURSES = [
  'CSE',
  'AI ML',
  'AI DS',
  'ISE',
  'ECE',
  'EEE',
  'IOT',
  'MECHANICAL',
  'CIVIL',
] as const;

export const EXTRA_LABELS = [
  'LeetCode',
  'HackerRank',
  'Codeforces',
  'TryHackMe',
  'Portfolio',
  'Other',
] as const;

/**
 * Label for the student id field. First years and lateral-entry 2nd years have
 * no USN yet, so they are asked for their registration number.
 */
export function studentIdLabel(year: string, entry: EntryType = 'regular'): string {
  return needsRegistrationNumber(year, entry) ? 'Registration Number' : 'USN';
}

/**
 * Label for a stored id. The entry type is not stored, so a lateral-entry 2nd
 * year's registration number is recognised by not having the USN structure;
 * keying on the year alone labelled it a USN in the admin console.
 */
export function storedIdLabel(year: string, id: string): string {
  return year === '1st' || !USN_PATTERN.test(id) ? 'Registration Number' : 'USN';
}

export function needsLanguages(year: string): boolean {
  return year === '1st';
}

export const NO_LANGUAGE = 'NA (none yet)';
export const MAX_LANGUAGES = 12;

/**
 * Languages offered to first-year applicants. `NO_LANGUAGE` is exclusive: it
 * cannot be combined with an actual language.
 */
export const PROGRAMMING_LANGUAGES = [
  NO_LANGUAGE,
  'C',
  'C++',
  'C#',
  'Java',
  'Python',
  'JavaScript',
  'TypeScript',
  'Go',
  'Rust',
  'Kotlin',
  'Swift',
  'Dart',
  'Ruby',
  'PHP',
  'R',
  'MATLAB',
  'Julia',
  'Scala',
  'Perl',
  'Haskell',
  'Elixir',
  'Erlang',
  'Clojure',
  'OCaml',
  'F#',
  'Lua',
  'Groovy',
  'Objective-C',
  'Visual Basic',
  'Assembly',
  'Bash / Shell',
  'PowerShell',
  'SQL',
  'HTML / CSS',
  'Solidity',
  'Zig',
  'Nim',
  'Fortran',
  'COBOL',
  'Pascal',
  'Prolog',
  'Scheme',
  'Racket',
  'Verilog',
  'VHDL',
] as const;

export function isKnownLanguage(value: string): boolean {
  return (PROGRAMMING_LANGUAGES as readonly string[]).includes(value);
}
