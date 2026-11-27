import type { ColumnSource } from "./column-source";

// One raw backup row seen under today's column names: renamed columns are read from their old name, columns the backup lacks get their fallback.
export function viewBackupRow(raw: Record<string, unknown>, sources: ColumnSource[]): Record<string, unknown> {
  const view: Record<string, unknown> = {};
  for (const { column, source, fallback } of sources) {
    if (source === null) view[column] = fallback;
    else if (source in raw) view[column] = raw[source];
  }
  return view;
}
