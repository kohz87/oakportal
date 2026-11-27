import type { BackupRow } from "./restore-types";

const NEWLINE = 10;
const DAMAGED = "Backup data is damaged.";

// One JSON object per non-empty line, read straight from the bytes one line at a time (no string of the whole entry is built, so
// an entry larger than a string can be is fine). A line that is not an object means the backup is damaged.
export function parseNdjsonRows(bytes: Uint8Array): BackupRow[] {
  const decoder = new TextDecoder();
  const rows: BackupRow[] = [];
  let start = 0;
  while (start < bytes.byteLength) {
    let end = bytes.indexOf(NEWLINE, start);
    if (end === -1) end = bytes.byteLength;
    const line = decoder.decode(bytes.subarray(start, end));
    start = end + 1;
    if (line.trim() === "") continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error(DAMAGED);
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(DAMAGED);
    rows.push(value as BackupRow);
  }
  return rows;
}
