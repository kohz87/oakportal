import type { SourcePort } from "../source/source-port";
import type { SourceRow, TableSpec } from "./types";

// Reads one Oakcloud table with the columns the map names, returned under Prisma field names.
export async function readSourceRows(
  source: SourcePort,
  spec: Pick<TableSpec, "source" | "map" | "scope">,
  sourceTenantId: string,
): Promise<SourceRow[]> {
  const entry = spec.map[spec.source];
  if (!entry) throw new Error(`Source map has no entry for ${spec.source}`);
  const fields = Object.entries(entry.cols);
  // Child tables have no tenant column; their rows are kept only when their parent was copied, so they are read whole.
  const tenantCol = entry.cols.tenantId;
  const tenant =
    spec.scope !== "all" && tenantCol
      ? { column: tenantCol, tenantId: sourceTenantId, orNull: spec.scope === "tenant-or-null" }
      : undefined;
  const rows = await source.readTable({
    table: entry.table,
    columns: [...new Set(fields.map(([, col]) => col))],
    tenant,
    orderBy: [entry.cols.id ?? "id"],
  });
  return rows.map((row) => Object.fromEntries(fields.map(([field, col]) => [field, row[col]])));
}
