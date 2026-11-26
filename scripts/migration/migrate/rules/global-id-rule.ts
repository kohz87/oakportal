import { migratedId } from "../transform/storage-id";
import type { FieldRule } from "../engine/types";

// Rows Oakcloud shares between tenants (no tenant id) get a per-workspace id, so each workspace keeps its own copy.
export function globalIdRule(): FieldRule {
  return {
    to: "id",
    transform: (value, row, ctx) => (row.tenantId ? value : migratedId(ctx.workspaceId, "global:" + String(value))),
  };
}
