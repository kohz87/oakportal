import { listSourceTenants } from "./list-source-tenants";
import type { SourceTenant } from "./list-source-tenants";
import type { SourcePort } from "./source-port";

export type { SourceTenant };

// The Oakcloud tenant to copy. One tenant in the source is picked automatically; with more, SOURCE_TENANT_SLUG names it.
export async function pickSourceTenant(source: SourcePort, requestedSlug: string | undefined): Promise<SourceTenant> {
  const rows = await listSourceTenants(source);
  if (requestedSlug) {
    const match = rows.find((r) => r.slug === requestedSlug);
    if (!match) throw new Error("SOURCE_TENANT_SLUG does not match a tenant in the source");
    return match;
  }
  if (rows.length === 1) return rows[0];
  if (rows.length === 0) throw new Error("The source has no tenant to copy");
  throw new Error("The source has several tenants: set SOURCE_TENANT_SLUG to the one to copy");
}
