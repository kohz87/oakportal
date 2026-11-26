import type { SourceConnection } from "../source/source-connection";
import type { SourceRow, TableSpec } from "./types";

// Reads one Oakcloud table with the columns the map names, aliased back to Prisma field names.
export async function readSourceRows(
  source: SourceConnection,
  spec: Pick<TableSpec, "source" | "map" | "scope">,
  sourceTenantId: string,
): Promise<SourceRow[]> {
  const entry = spec.map[spec.source];
  if (!entry) throw new Error(`Source map has no entry for ${spec.source}`);
  const fields = Object.entries(entry.cols);
  const select = fields.map(([field, col]) => `"${col}" AS "${field}"`).join(", ");
  // Child tables have no tenant column; their rows are kept only when their parent was copied, so they are read whole.
  const tenantCol = entry.cols.tenantId;
  const params: unknown[] = [];
  let where = "";
  if (spec.scope !== "all" && tenantCol) {
    params.push(sourceTenantId);
    where =
      spec.scope === "tenant-or-null"
        ? ` WHERE ("${tenantCol}" = $1 OR "${tenantCol}" IS NULL)`
        : ` WHERE "${tenantCol}" = $1`;
  }
  const sql = `SELECT ${select} FROM "${entry.table}"${where} ORDER BY "${entry.cols.id ?? "id"}"`;
  return source.query<SourceRow>(sql, params);
}
