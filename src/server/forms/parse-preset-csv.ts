import { parseCsvText } from "@/lib/csv/parse-csv-text";

export interface PresetOptionRow {
  value: string;
  label: string;
}

export interface PresetCsvError {
  row: number;
  column?: "value" | "label";
  message: string;
}

export interface ParsedPresetCsv {
  options: PresetOptionRow[];
  errors: PresetCsvError[];
  totalRows: number;
}

const MAX_BYTES = 5_000_000;
const MAX_ROWS = 5000;
const MAX_VALUE = 200;
const MAX_LABEL = 500;

// Reads a list from CSV: a header of "label", or "value,label" (any case). Row 1 is the header, so the first data row is row 2.
// The messages are plain; the caller puts the row number in front. Nothing is saved from a file with any error.
export function parsePresetCsv(csv: string): ParsedPresetCsv {
  if (Buffer.byteLength(csv, "utf8") > MAX_BYTES) {
    return { options: [], errors: [{ row: 0, message: "the file is over 5 MB." }], totalRows: 0 };
  }
  const text = csv.startsWith("\uFEFF") ? csv.slice(1) : csv;
  const records = parseCsvText(text);
  const numbered = records.map((cells, index) => ({ row: index + 1, cells: cells.map((cell) => cell.trim()) }))
    .filter((record) => record.cells.some((cell) => cell !== ""));
  const header = numbered[0];
  if (!header) return { options: [], errors: [{ row: 1, message: "the file has no header row." }], totalRows: 0 };
  const names = header.cells.map((cell) => cell.toLowerCase());
  const withValue = names.length === 2 && names[0] === "value" && names[1] === "label";
  const labelOnly = names.length === 1 && names[0] === "label";
  if (!withValue && !labelOnly) {
    return { options: [], errors: [{ row: header.row, message: "the header must be label, or value,label." }], totalRows: 0 };
  }
  const body = numbered.slice(1);
  if (body.length === 0) return { options: [], errors: [{ row: 0, message: "The file has no choices." }], totalRows: 0 };
  if (body.length > MAX_ROWS) {
    return { options: [], errors: [{ row: header.row, message: "the list has more than 5000 rows." }], totalRows: body.length };
  }
  const errors: PresetCsvError[] = [];
  const options: PresetOptionRow[] = [];
  const seen = new Set<string>();
  for (const record of body) {
    const label = (withValue ? record.cells[1] : record.cells[0]) ?? "";
    const value = withValue ? (record.cells[0] ?? "") : label;
    if (withValue && value === "") errors.push({ row: record.row, column: "value", message: "the value is empty." });
    if (withValue && value.length > MAX_VALUE) errors.push({ row: record.row, column: "value", message: "the value is over 200 characters." });
    if (label === "") errors.push({ row: record.row, column: "label", message: "the label is empty." });
    if (label.length > MAX_LABEL) errors.push({ row: record.row, column: "label", message: "the label is over 500 characters." });
    if (value !== "" && seen.has(value)) errors.push({ row: record.row, column: "value", message: 'the value "' + value + '" is repeated.' });
    seen.add(value);
    options.push({ value, label });
  }
  return { options: errors.length > 0 ? [] : options, errors, totalRows: body.length };
}
