import { downloadTextFile } from "~/lib/download";

const FORMULA_TRIGGER_RE = /^[\t\r]|^[ \t]*[=+\-@]/;
const PLAIN_NEGATIVE_NUMBER_RE = /^-\d+(?:\.\d+)?$/;

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value);
  // Prefix spreadsheet formula triggers with a single quote to mitigate CSV injection in Excel/Sheets.
  const text =
    FORMULA_TRIGGER_RE.test(raw) && !PLAIN_NEGATIVE_NUMBER_RE.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export function downloadCsv(filename: string, rows: readonly (readonly string[])[]): void {
  const body = buildCsv(rows);
  downloadTextFile(body, filename, "text/csv;charset=utf-8;");
}
