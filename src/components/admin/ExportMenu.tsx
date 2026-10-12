'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileJson, FileSpreadsheet, FileText, Table } from 'lucide-react';
import type { Application } from '../../lib/application-types';
import { EXPORT_COLUMNS, exportFilename, toCsv, toExportRow, toJson, toTsv } from '../../lib/export';
import { XLSX_MIME, buildXlsx } from '../../lib/xlsx';
import {
  APPLICATION_STATUSES,
  STATUS_LABELS,
  describeFilters,
  type AdminFilters,
} from '../../lib/admin-filters';
import { exportScopeFilters, type ExportScope } from '../../lib/export-scope';

interface ExportMenuProps {
  /** Rows currently shown, used when the wider fetch is unavailable. */
  apps: Application[];
  filters: AdminFilters;
  /** Fetches every row matching the given filters, not just the loaded page. */
  fetchAll: (filters: AdminFilters) => Promise<Application[] | null>;
}

type Format = 'xlsx' | 'csv' | 'tsv' | 'json';

const FORMATS: Array<{ id: Format; label: string; hint: string; icon: React.ReactNode }> = [
  { id: 'xlsx', label: 'Excel (.xlsx)', hint: 'opens directly in Excel', icon: <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'csv', label: 'CSV (.csv)', hint: 'universal, Excel-safe encoding', icon: <FileText className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'tsv', label: 'TSV (.tsv)', hint: 'paste into Sheets', icon: <Table className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'json', label: 'JSON (.json)', hint: 'full records, for scripts', icon: <FileJson className="w-3.5 h-3.5" aria-hidden="true" /> },
];

const SCOPES: Array<{ id: ExportScope; label: string }> = [
  { id: 'current', label: 'As filtered' },
  ...APPLICATION_STATUSES.map((s) => ({ id: s as ExportScope, label: `${STATUS_LABELS[s]} only` })),
  { id: 'all', label: 'All statuses' },
];

function download(filename: string, data: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function writeFile(format: Format, rows: Application[], filters: AdminFilters) {
  const table = rows.map(toExportRow);
  if (format === 'xlsx') {
    const bytes = buildXlsx({ name: 'Applications', headers: [...EXPORT_COLUMNS], rows: table });
    // Copy into a plain ArrayBuffer: TypeScript's BlobPart excludes the
    // SharedArrayBuffer-backed variant of Uint8Array.
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    download(exportFilename('xlsx', filters), buffer, XLSX_MIME);
  } else if (format === 'csv') {
    download(exportFilename('csv', filters), toCsv(EXPORT_COLUMNS, table), 'text/csv;charset=utf-8');
  } else if (format === 'tsv') {
    download(exportFilename('tsv', filters), toTsv(EXPORT_COLUMNS, table), 'text/tab-separated-values;charset=utf-8');
  } else {
    download(exportFilename('json', filters), toJson(rows), 'application/json');
  }
}

/**
 * Export of the applications the chosen scope matches, in the format the
 * reviewer picks. The scope only overrides the status; year, branch, section
 * and search from the tracker still apply.
 *
 * The rows come from a fresh request rather than the loaded page, because the
 * tracker caps its list and an export that silently stops at the cap is worse
 * than no export.
 */
export function ExportMenu({ apps, filters, fetchAll }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<ExportScope>('current');
  const [busy, setBusy] = useState<Format | null>(null);
  const [note, setNote] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const scoped = exportScopeFilters(filters, scope);
  const activeFilters = describeFilters(scoped);

  const run = async (format: Format) => {
    setBusy(format);
    setNote('');
    try {
      const fetched = await fetchAll(scoped);
      // Fall back to the loaded page only when it was loaded with the same
      // filters; otherwise "Accepted only" could export pending rows.
      const rows = fetched ?? (scope === 'current' ? apps : null);
      if (rows === null) {
        setNote('Could not load records for export. Try again.');
        return;
      }
      if (rows.length === 0) {
        setNote('Nothing to export for these filters.');
        return;
      }
      writeFile(format, rows, scoped);
      setNote(`${rows.length} record${rows.length === 1 ? '' : 's'} exported.`);
      setOpen(false);
      setTimeout(() => setNote(''), 4000);
    } catch (err) {
      console.error('Export failed:', err);
      setNote('Export failed. Try a different format or reload.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-xs font-mono cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
        <span>Export</span>
        <ChevronDown className="w-3 h-3 text-ink-muted" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export"
          className="absolute right-0 mt-2 w-72 z-40 rounded-2xl border border-border bg-surface shadow-2xl p-2"
        >
          <fieldset className="px-2 pt-1 pb-2 border-b border-border mb-1">
            <legend className="text-[10px] font-mono uppercase tracking-wider text-ink-muted mb-1.5">Which applications</legend>
            <div className="flex flex-wrap gap-1.5">
              {SCOPES.map((s) => (
                <label key={s.id}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-mono cursor-pointer ${
                    scope === s.id ? 'border-accent bg-accent/10 text-accent' : 'border-border text-ink-muted hover:text-ink'
                  }`}>
                  <input type="radio" name="export-scope" value={s.id} checked={scope === s.id}
                    onChange={() => setScope(s.id)} className="sr-only" />
                  {s.label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="px-2 py-1.5 text-[10px] font-mono uppercase tracking-wider text-ink-muted">
            {activeFilters.length > 0 ? `Exporting: ${activeFilters.join(' • ')}` : 'Exporting: all applications'}
          </p>
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => run(f.id)}
              className="w-full text-left px-2 py-2 rounded-xl hover:bg-subsurface cursor-pointer disabled:opacity-50 flex items-start gap-2"
            >
              <span className="text-accent mt-0.5">{f.icon}</span>
              <span>
                <span className="block text-xs font-mono text-ink">
                  {busy === f.id ? 'Preparing…' : f.label}
                </span>
                <span className="block text-[10px] font-mono text-ink-muted">{f.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {note && (
        <p className="absolute right-0 top-full mt-1 whitespace-nowrap text-[10px] font-mono text-accent" aria-live="polite">
          {note}
        </p>
      )}
    </div>
  );
}
