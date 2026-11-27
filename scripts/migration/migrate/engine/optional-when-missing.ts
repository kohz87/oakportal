import { isCreatorStyleLink } from "./creator-style-link";
import { isStatusBearingLink } from "./status-bearing-link";
import type { TargetColumn } from "./target-columns";
import type { TableSpec } from "./types";

// True when a parent that is not there should leave the link empty instead of skipping the row: the column allows null and
// the parent is the table's own earlier version, or a User (an account that was not carried over) on a link where a blank is
// harmless (who created or uploaded it) or that carries a status (who deleted, waived, owns it; reported per table and column).
// Any other link to a missing person skips the row.
export function optionalWhenMissing(spec: TableSpec, cols: Map<string, TargetColumn>, field: string, parentModel: string): boolean {
  if (cols.get(field)?.nullable !== true) return false;
  if (parentModel === spec.target) return true;
  return parentModel === "User" && (isCreatorStyleLink(field) || isStatusBearingLink(spec.target, field));
}
