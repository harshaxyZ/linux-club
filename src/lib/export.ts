import type { Application } from './application-types';
import { storedIdLabel } from './form-options';

/** Columns exported, in order. Kept in one place so every format matches. */
export const EXPORT_COLUMNS = [
  'Full Name',
  'USN / Reg No',
  'ID Type',
  'Year',
  'Section',
  'Branch',
  'Email',
  'Phone',
  'GitHub',
  'LinkedIn',
  'Extra Profiles',
  'Languages',
  'Statement',
  'Status',
  'Submitted (local)',
  'Submitted (ISO)',
] as const;

export function toExportRow(app: Application): Array<string | number> {
  return [
    app.full_name,
    app.usn,
    storedIdLabel(app.year, app.usn),
    app.year,
    app.section,
    app.course,
    app.email,
    // Kept as text: a leading zero or a 10-digit number would otherwise be
    // mangled into scientific notation by spreadsheet software.
    app.phone,
    app.github_url ?? '',
    app.linkedin_url ?? '',
    (app.extra_links ?? [])
      .filter((l) => l && l.url)
      .map((l) => `${l.label}: ${l.url}`)
      .join(' | '),
    (app.languages ?? []).join('; '),
    app.about_text,
    app.status,
    new Date(app.created_at).toLocaleString(),
    app.created_at,
  ];
}

/**
 * Neutralises spreadsheet formulas in applicant-controlled text.
 *
 * Excel, Sheets and LibreOffice evaluate a CSV/TSV cell that starts with `=`,
 * `+`, `-` or `@` (or a tab/CR followed by one) as a formula. full_name and the
 * statement are free text, so an applicant could submit
 * `=HYPERLINK("http://evil/x","click")` or a DDE payload that runs when a
 * reviewer opens the export. A leading apostrophe makes the cell plain text
 * and is hidden by spreadsheet apps. Leading whitespace is checked too, since
 * some importers trim it before deciding. Numbers are left alone.
 * (XLSX is unaffected: buildXlsx writes inline strings, never <f> formulas.)
 */
const FORMULA_START = /^[\s\u00A0]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/;

export function neutralizeFormula(value: string | number): string | number {
  if (typeof value === 'number') return value;
  const text = String(value ?? '');
  return FORMULA_START.test(text) ? `'${text}` : text;
}

/**
 * RFC 4180 CSV with a UTF-8 BOM and CRLF endings, which is what Excel needs to
 * read non-ASCII names correctly instead of showing mojibake.
 */
export function toCsv(headers: readonly string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => `"${String(neutralizeFormula(v ?? '')).replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Tab-separated, for pasting straight into Sheets or Excel. */
export function toTsv(headers: readonly string[], rows: Array<Array<string | number>>): string {
  const clean = (v: string | number) => String(neutralizeFormula(v ?? '')).replace(/[\t\r\n]+/g, ' ');
  return [headers.join('\t'), ...rows.map((r) => r.map(clean).join('\t'))].join('\r\n');
}

export function toJson(apps: Application[]): string {
  return JSON.stringify(apps, null, 2);
}

/** `ossc-applications-2026-09-19_1st-year_CSE_sec-A_pending.csv` */
export function exportFilename(
  extension: string,
  filters: { year: string; status: string; search: string; branch?: string; section?: string }
): string {
  const slug = (v: string) => v.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const parts = ['ossc-applications', new Date().toISOString().slice(0, 10)];
  if (filters.year !== 'All') parts.push(`${filters.year}-year`);
  if (filters.branch && filters.branch !== 'All') parts.push(slug(filters.branch));
  if (filters.section) parts.push(`sec-${slug(filters.section)}`);
  if (filters.status !== 'All') parts.push(filters.status);
  if (filters.search) parts.push(`search-${slug(filters.search).slice(0, 20)}`);
  return `${parts.join('_')}.${extension}`;
}
