import { SOURCE_IDENTITY } from "../source-map/source-identity";
import type { SourcePort } from "./source-port";

export type SourceTenant = { id: string; name: string; slug: string };

// Every Oakcloud workspace (tenant) in the source, ordered by slug.
export async function listSourceTenants(source: SourcePort): Promise<SourceTenant[]> {
  const t = SOURCE_IDENTITY.Workspace;
  const rows = await source.readTable({ table: t.table, columns: [t.cols.id, t.cols.name, t.cols.slug], orderBy: [t.cols.slug] });
  return rows.map((r) => ({ id: String(r[t.cols.id]), name: String(r[t.cols.name]), slug: String(r[t.cols.slug]) }));
}
