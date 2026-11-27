import type { BackupRow } from "../restore-types";

// Sets a column on a backup row and says whether the value changed.
export function setColumn(row: BackupRow, column: string, value: unknown): boolean {
  const before = row[column] ?? null;
  row[column] = value;
  return before !== (value ?? null);
}
