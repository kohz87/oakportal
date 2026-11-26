import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The workspace's backup schedule, or null when none has been saved yet.
export async function getBackupSchedule(ctx: Ctx) {
  await requirePermission(ctx, "backup", "read");
  return getScopedDb(ctx).backupSchedule.findFirst({ where: {} });
}
