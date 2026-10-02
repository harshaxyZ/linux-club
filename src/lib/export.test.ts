import { describe, expect, it } from 'vitest';
import { EXPORT_COLUMNS, neutralizeFormula, toCsv, toExportRow, toTsv } from './export';
import type { Application } from './application-types';

const app = (over: Partial<Application> = {}): Application => ({
  id: '00000000-0000-0000-0000-000000000001',
  full_name: 'Asha Rao',
  usn: '1DB23CS001',
  year: '4th',
  course: 'CSE',
  section: 'A',
  email: 'asha@example.com',
  phone: '9876543210',
  github_url: null,
  linkedin_url: null,
  languages: [],
  extra_links: [],
  about_text: 'I want to contribute to open source projects.',
  status: 'pending',
  created_at: '2026-10-01T10:00:00.000Z',
  ...over,
});

const PAYLOADS = [
  '=HYPERLINK("http://evil/x","click")',
  '+cmd|"/c calc"!A0',
  '-2+3',
  '@SUM(A1:A9)',
  '\t=1+1',
  '\r=1+1',
  '  =1+1',
  '\uFF1DHYPERLINK("http://evil")',
];

describe('neutralizeFormula', () => {
  it.each(PAYLOADS)('prefixes %j with an apostrophe', (p) => {
    expect(neutralizeFormula(p)).toBe(`'${p}`);
  });

  it.each(['Asha Rao', 'mithun@gmail.com', 'C++ and Rust', '1DB23CS001', ''])('leaves %j unchanged', (v) => {
    expect(neutralizeFormula(v)).toBe(v);
  });

  it('leaves numbers alone', () => {
    expect(neutralizeFormula(-5)).toBe(-5);
  });
});

// Regression: toCsv/toTsv quoted cells but kept a leading "=", so an applicant's
// full_name or statement became a live formula in a reviewer's spreadsheet.
describe('exports never start a cell with a formula character', () => {
  const evil = app({ full_name: '=HYPERLINK("http://evil/x","click")', about_text: '@SUM(1+1)*cmd|" /C calc"!A0' });
  const rows = [toExportRow(evil)];

  const cellStarts = (cells: string[]) => cells.filter((c) => /^[=+\-@]/.test(c));

  it('CSV', () => {
    const csv = toCsv(EXPORT_COLUMNS, rows);
    const dataLine = csv.replace(/^\uFEFF/, '').split('\r\n')[1];
    // Cells are "..."-quoted; strip the quotes to see what the app evaluates.
    const cells = dataLine.match(/"(?:[^"]|"")*"/g)!.map((c) => c.slice(1, -1).replace(/""/g, '"'));
    expect(cellStarts(cells)).toEqual([]);
    expect(cells[0]).toBe(`'=HYPERLINK("http://evil/x","click")`);
  });

  it('TSV', () => {
    const tsv = toTsv(EXPORT_COLUMNS, rows);
    const cells = tsv.split('\r\n')[1].split('\t');
    expect(cells).toHaveLength(EXPORT_COLUMNS.length);
    expect(cellStarts(cells)).toEqual([]);
    expect(cells[12].startsWith(`'@SUM`)).toBe(true);
  });

  it('keeps ordinary rows byte-identical', () => {
    const csv = toCsv(EXPORT_COLUMNS, [toExportRow(app())]);
    expect(csv).toContain('"Asha Rao","1DB23CS001"');
  });
});
