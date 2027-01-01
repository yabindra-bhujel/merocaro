import { downloadTextFile } from "~/lib/download";

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const text = String(value);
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
