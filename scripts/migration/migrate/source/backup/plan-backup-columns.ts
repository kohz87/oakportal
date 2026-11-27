import type { ColumnSource } from "./column-source";
import type { GapPlan } from "./gap-plan-types";
import { describeAbsentColumn } from "./describe-absent-column";
import { resolveFallback } from "./resolve-fallback";
import type { SourceValueKind } from "./source-value-kind";

export interface PlanOptions {
  /** The column a read filters on for the tenant: it must come from the backup itself, never from a fallback. */
  tenantColumn?: string;
  /** Every column a read filters on (tenant, equals, notNull, isNull). */
  filterColumns?: ReadonlySet<string>;
  kinds?: Record<string, SourceValueKind>;
  now?: Date;
}

// Decides, for each column a read needs, which backup column feeds it. A column the backup lacks is allowed only when an
// Oakcloud update missing from the backup adds it (a notice says so). Any other absence is a blocker that names the table.
// A fallback never feeds a tenant filter, a filter on a column the missing update also fills from other data, or a NOT NULL
// column whose default cannot be evaluated: each of those is a blocker, because the rows would be dropped or mis-filled.
export function planBackupColumns(
  table: string,
  backupTable: string,
  backupColumns: readonly string[],
  columns: string[],
  plan: GapPlan,
  notices: Set<string>,
  options: PlanOptions = {},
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
    const where = "The backup table " + backupTable + " has no column " + column + ": Oakcloud update " + traced.columnAddedBy + " adds it and this backup does not have that update";
    if (options.tenantColumn === column) {
      throw new Error(where + ". Rows cannot be told apart by workspace without it, so the table cannot be imported from this backup.");
    }
    if (traced.columnBackfilled && options.filterColumns?.has(column) === true) {
      throw new Error(where + ", and that update fills the column from other data, which the backup lacks. Rows cannot be selected without it.");
    }
    if (traced.columnUnfillable) {
      throw new Error(where + ", and its default is an expression this importer cannot evaluate. The backup cannot be imported.");
    }
    notices.add(describeAbsentColumn(table, column, traced.columnAddedBy, traced.columnDefault, traced.columnBackfilled));
    return { column, source: null, fallback: resolveFallback(traced.columnDefault, options.kinds?.[column], options.now ?? new Date()) };
  });
}
