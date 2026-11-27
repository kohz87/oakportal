import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface LastRestore {
  at: string;
  by: string;
  summary: string;
}

// The newest "backup restored" audit entry of the workspace, or null. The dialog shows it when a restore request timed out, so
// the person can see whether the restore finished. Needs backup:read.
export async function readLastRestore(ctx: Ctx): Promise<LastRestore | null> {
  await requirePermission(ctx, "backup", "read");
  const row = await getScopedDb(ctx).auditLog.findFirst({
    where: { action: "BACKUP_RESTORED" },
    orderBy: { at: "desc" },
    select: { at: true, actorName: true, summary: true },
  });
  return row ? { at: row.at.toISOString(), by: row.actorName, summary: row.summary } : null;
}
