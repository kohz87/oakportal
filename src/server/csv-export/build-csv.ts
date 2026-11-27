import { escapeCsvCell } from "../audit-log/escape-csv-cell";

// Rows of text as CSV: every cell quoted, formula-looking cells neutralised by escapeCsvCell (a leading = + - @ tab or CR gets
// an apostrophe), CRLF line ends. Missing values become empty cells.
export function buildCsv(header: readonly string[], rows: readonly (readonly (string | null | undefined)[])[]): string {
  const lines = [header, ...rows].map((cells) => cells.map((cell) => escapeCsvCell(cell ?? "")).join(","));
  return lines.join("\r\n") + "\r\n";
}
