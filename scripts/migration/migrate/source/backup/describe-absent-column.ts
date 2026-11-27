import { isNowDefault } from "./is-now-default";
import type { ColumnDefault } from "./migration-change";

// The report warning for a column the backup lacks because an Oakcloud update it has not had adds it.
export function describeAbsentColumn(table: string, column: string, migration: string, fallback: ColumnDefault, backfilled = false): string {
  const value = fallback === null ? "empty (null)" : isNowDefault(fallback) ? "the time of the import" : "the default " + JSON.stringify(fallback);
  const note = backfilled ? " Oakcloud also fills this column from other data, which the backup does not have." : "";
  return "Column " + table + "." + column + " is added by Oakcloud update " + migration + ", which this backup does not have; it is read as " + value + "." + note;
}
