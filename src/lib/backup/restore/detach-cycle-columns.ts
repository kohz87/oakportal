import type { BackupRow } from "./restore-types";

export interface CycleFixup {
  column: string;
  rows: BackupRow[];
}

// Sets the circular-link columns of these rows to null (so the rows can go in whatever the order inside the table or between
// tables) and returns the real values, to be written back once every table is in.
export function detachCycleColumns(rows: BackupRow[], columns: readonly string[]): CycleFixup[] {
  return columns.map((column) => {
    const saved: BackupRow[] = [];
    for (const row of rows) {
      const value = row[column];
      if (value === null || value === undefined) continue;
      saved.push({ id: row.id, [column]: value });
      row[column] = null;
    }
    return { column, rows: saved };
  });
}
