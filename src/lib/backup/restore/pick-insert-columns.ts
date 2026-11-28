import type { BackupRow, TableColumn } from "./restore-types";

// The columns to insert for a backup from an earlier version, worked out from the rows as they are right before the insert (after
// the restore has set revoked, cancelled and similar columns on them): the live columns that any row has a key for. A live column no
// row has is left out, so it takes its default or NULL; a key the table no longer has is dropped. Undefined when there is nothing to insert.
export function pickInsertColumns(rows: BackupRow[], live: TableColumn[] | undefined): string[] | undefined {
  if (rows.length === 0 || !live) return undefined;
  const keys = new Set<string>();
  for (const row of rows) for (const key of Object.keys(row)) keys.add(key);
  return live.filter((column) => keys.has(column.name)).map((column) => column.name);
}
