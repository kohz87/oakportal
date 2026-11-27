import type { MigrationContext } from "../context/types";
import type { SourceRow, TableSpec } from "./types";
import type { TargetColumn } from "./target-columns";

// Remembers each nullable target column the source does not provide, so the report can list them once ("New in Oakportal, left
// empty"). They are columns Oakcloud has no data for, not problems with a table.
export function noteUnmapped(ctx: MigrationContext, spec: TableSpec, rows: SourceRow[], cols: Map<string, TargetColumn>): void {
  if (rows.length === 0) return;
  const provided = new Set([
    ...Object.keys(spec.map[spec.source]?.cols ?? {}),
    ...(spec.rules ?? []).map((r) => r.to),
    ...(spec.files ?? []).flatMap((f) => [f.to, ...(f.sha256To ? [f.sha256To] : []), ...(f.sizeTo ? [f.sizeTo] : [])]),
  ]);
  for (const c of cols.values()) {
    if (c.name !== "workspaceId" && !provided.has(c.name) && !(c.name in rows[0])) ctx.newColumns.add(spec.target + "." + c.name);
  }
}
