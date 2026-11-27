import type { TargetColumn } from "./target-columns";
import type { TableSpec } from "./types";

// True when a parent that is not there should leave the link empty instead of skipping the row: the column allows null and the
// parent is a User (people from other workspaces or accounts that were not carried over) or the table's own earlier version.
export function optionalWhenMissing(spec: TableSpec, cols: Map<string, TargetColumn>, field: string, parentModel: string): boolean {
  return cols.get(field)?.nullable === true && (parentModel === "User" || parentModel === spec.target);
}
