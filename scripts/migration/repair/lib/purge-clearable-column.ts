import type { PurgeFk } from "./purge-types";

// The column of a foreign key that may be set empty to break a circle, or null when every column is required.
// workspaceId is never chosen: it stays set so the key keeps pointing inside the workspace.
export function purgeClearableColumn(fk: PurgeFk): string | null {
  const column = fk.columns.find((c) => !c.notNull && c.name !== "workspaceId");
  return column === undefined ? null : column.name;
}
