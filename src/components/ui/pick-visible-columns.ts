import type { DataColumn } from "./data-table-types";

// The columns to draw: all of them, or only those whose key is in visibleKeys (column order is kept).
export function pickVisibleColumns<T>(columns: readonly DataColumn<T>[], visibleKeys?: readonly string[]): readonly DataColumn<T>[] {
  if (!visibleKeys) return columns;
  const keep = new Set(visibleKeys);
  return columns.filter((column) => keep.has(column.key));
}
