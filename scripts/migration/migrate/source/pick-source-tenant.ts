import { SOURCE_IDENTITY } from "../source-map/source-identity";
import type { SourceConnection } from "./source-connection";

export type SourceTenant = { id: string; name: string; slug: string };

// The Oakcloud tenant to copy. One tenant in the source is picked automatically; with more, SOURCE_TENANT_SLUG names it.
export async function pickSourceTenant(source: SourceConnection, requestedSlug: string | undefined): Promise<SourceTenant> {
  const t = SOURCE_IDENTITY.Workspace;
  const rows = await source.query<SourceTenant>(
    `SELECT "${t.cols.id}" AS id, "${t.cols.name}" AS name, "${t.cols.slug}" AS slug FROM "${t.table}" ORDER BY "${t.cols.slug}"`,
  );
  if (requestedSlug) {
    const match = rows.find((r) => r.slug === requestedSlug);
    if (!match) throw new Error("SOURCE_TENANT_SLUG does not match a tenant in the source");
    return match;
  }
  if (rows.length === 1) return rows[0];
  if (rows.length === 0) throw new Error("The source has no tenant to copy");
  throw new Error("The source has several tenants: set SOURCE_TENANT_SLUG to the one to copy");
}
