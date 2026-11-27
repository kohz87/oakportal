import type { PurgeFk } from "./purge-types";
import { purgeQuote } from "./purge-quote";

// The condition that picks a table's rows for workspace $1. A scoped table is filtered by workspaceId. A child table is
// filtered through its parent: it holds a row of this workspace when a parent row of this workspace points at it.
export function buildPurgeWhere(table: string, alias: string, scoped: ReadonlySet<string>, fks: PurgeFk[], depth = 0): string {
  if (scoped.has(table)) return alias + '."workspaceId" = $1';
  if (depth > 4) throw new Error("A table is too far from the workspace to follow: " + table);
  const parts: string[] = [];
  for (const fk of fks) {
    if (fk.table !== table || fk.refTable === table) continue;
    const inner = "p" + (depth + 1);
    let inside: string;
    try {
      inside = buildPurgeWhere(fk.refTable, inner, scoped, fks, depth + 1);
    } catch {
      continue;
    }
    const link = fk.columns.map((c, i) => inner + "." + purgeQuote(fk.refColumns[i]) + " = " + alias + "." + purgeQuote(c.name)).join(" AND ");
    parts.push("EXISTS (SELECT 1 FROM " + purgeQuote(fk.refTable) + " " + inner + " WHERE " + link + " AND " + inside + ")");
  }
  if (parts.length === 0) throw new Error("No way to tell which workspace a row of " + table + " belongs to");
  return parts.length === 1 ? parts[0] : "(" + parts.join(" OR ") + ")";
}
