import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface RegisterState {
  /** When the register copy was last updated, or null when unknown. */
  dataAsOf: string | null;
  entityCount: number;
}

// The register's state for this workspace, read without the ACRA permission (a visitor has none). Null before the first sync.
export async function readRegisterState(ctx: Ctx): Promise<RegisterState | null> {
  const row = await getScopedDb(ctx).acraSyncState.findFirst({
    where: { id: "main" },
    select: { collectionLastUpdatedAt: true, entityCount: true },
  });
  return row ? { dataAsOf: row.collectionLastUpdatedAt, entityCount: row.entityCount } : null;
}
