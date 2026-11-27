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
  const trace: SourceTrace = { table, column, tableCreatedBy: null, columnAddedBy: null, columnDefault: null, columnBackfilled: false, columnUnfillable: false };
  for (const name of [...missing].reverse()) {
    const change = Object.hasOwn(changes, name) ? changes[name] : undefined;
    if (change === undefined) continue;
    const added = Object.hasOwn(change.addsColumns, trace.table) ? change.addsColumns[trace.table] : undefined;
    if (trace.column !== null && trace.columnAddedBy === null && added !== undefined && Object.hasOwn(added, trace.column)) {
      trace.columnAddedBy = name;
      trace.columnDefault = added[trace.column];
      trace.columnBackfilled = change.backfills?.[trace.table]?.includes(trace.column) === true;
      trace.columnUnfillable = change.unfillable?.[trace.table]?.includes(trace.column) === true;
    }
    if (trace.columnAddedBy === null) {
      // Renames inside one migration are walked back to front, so a chain a to b to c traces c to a.
      for (const rename of [...change.renamesColumns].reverse()) {
        if (rename.table === trace.table && rename.to === trace.column) trace.column = rename.from;
      }
    }
    if (change.createsTables.includes(trace.table)) {
      trace.tableCreatedBy = name;
      break;
    }
    for (const rename of [...change.renamesTables].reverse()) if (rename.to === trace.table) trace.table = rename.from;
  }
  return trace;
}
