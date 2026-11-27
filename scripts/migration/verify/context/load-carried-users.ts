import type { MigrationContext } from "../../migrate/context/types";
import { IDENTITY_SPECS } from "../../migrate/modules/identity/identity-specs";
import { readSourceRows } from "../../migrate/engine/read-source-rows";

// The source users the migrator carries over (it skips a user with no usable email). They fill ctx.copied for User, so a link to
// any other person is expected to be empty, exactly as the migrator leaves it.
export async function loadCarriedUsers(ctx: MigrationContext): Promise<void> {
  const spec = IDENTITY_SPECS[0];
  const rows = await readSourceRows(ctx.source, spec, ctx.sourceTenantId);
  const carried = new Map<string, string>();
  for (const row of rows) if (!spec.skip?.(row, ctx) && row.id !== undefined && row.id !== null) carried.set(String(row.id), String(row.id));
  ctx.copied.set("User", carried);
}
