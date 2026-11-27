import type { SourceTrace } from "./gap-plan-types";
import type { MigrationChange } from "./migration-change";

// Walks the missing migrations from the newest back to the oldest and follows a table or column to its name in the backup
// and to the migration that creates it or adds it (when that migration is one the backup lacks).
export function traceSourceName(
  missing: readonly string[],
  changes: Record<string, MigrationChange>,
  table: string,
  column: string | null,
): SourceTrace {
  const trace: SourceTrace = { table, column, tableCreatedBy: null, columnAddedBy: null, columnDefault: null };
  for (const name of [...missing].reverse()) {
    const change = Object.prototype.hasOwnProperty.call(changes, name) ? changes[name] : undefined;
    if (change === undefined) continue;
    const added = change.addsColumns[trace.table];
    if (trace.column !== null && trace.columnAddedBy === null && added !== undefined && trace.column in added) {
      trace.columnAddedBy = name;
      trace.columnDefault = added[trace.column];
    }
    if (trace.columnAddedBy === null) {
      for (const rename of change.renamesColumns) {
        if (rename.table === trace.table && rename.to === trace.column) trace.column = rename.from;
      }
    }
    if (change.createsTables.includes(trace.table)) {
      trace.tableCreatedBy = name;
      break;
    }
    for (const rename of change.renamesTables) if (rename.to === trace.table) trace.table = rename.from;
  }
  return trace;
}
