import type { ColumnSource } from "./column-source";
import type { GapPlan } from "./gap-plan-types";
import { describeAbsentColumn } from "./describe-absent-column";

// Decides, for each column a read needs, which backup column feeds it. A column the backup lacks is allowed only when an
// Oakcloud update missing from the backup adds it (a notice says so). Any other absence is a blocker that names the table.
export function planBackupColumns(
  table: string,
  backupTable: string,
  backupColumns: readonly string[],
  columns: string[],
  plan: GapPlan,
  notices: Set<string>,
): ColumnSource[] {
  return columns.map((column) => {
    const traced = plan.trace(table, column);
    const name = traced.column ?? column;
    if (backupColumns.includes(name)) return { column, source: name, fallback: null };
    if (backupColumns.includes(column)) return { column, source: column, fallback: null };
    if (traced.columnAddedBy === null) {
      throw new Error(
        "The backup table " + backupTable + " has no column " + column + ", and no Oakcloud update missing from it adds it: the backup does not match this importer.",
      );
    }
    notices.add(describeAbsentColumn(table, column, traced.columnAddedBy, traced.columnDefault));
    return { column, source: null, fallback: traced.columnDefault };
  });
}
