import type { MigrationContext } from "../context/types";
import type { SourceRow, TableSpec } from "./types";
import type { TargetColumn } from "./target-columns";

// One warning per table for each nullable target column the source does not provide, so gaps are visible in the report.
export function noteUnmapped(ctx: MigrationContext, module: string, spec: TableSpec, rows: SourceRow[], cols: Map<string, TargetColumn>): void {
  if (rows.length === 0) return;
  const provided = new Set([
    ...Object.keys(spec.map[spec.source]?.cols ?? {}),
    ...(spec.rules ?? []).map((r) => r.to),
    ...(spec.files ?? []).flatMap((f) => [f.to, ...(f.sha256To ? [f.sha256To] : []), ...(f.sizeTo ? [f.sizeTo] : [])]),
  ]);
  const gaps = [...cols.values()].filter((c) => c.name !== "workspaceId" && !provided.has(c.name) && !(c.name in rows[0])).map((c) => c.name);
  if (gaps.length > 0) {
    ctx.warnings.push({ module, table: spec.target, sourceId: null, message: "no source column for: " + gaps.join(", ") + " (left empty)" });
  }
}
