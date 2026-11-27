import type { ColumnDefault } from "./migration-change";

// The report warning for a column the backup lacks because an Oakcloud update it has not had adds it.
export function describeAbsentColumn(table: string, column: string, migration: string, fallback: ColumnDefault): string {
  const value = fallback === null ? "empty (null)" : "the default " + JSON.stringify(fallback);
  return "Column " + table + "." + column + " is added by Oakcloud update " + migration + ", which this backup does not have; it is read as " + value + ".";
}
