import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { BACKUP_SELECT } from "./backup-select";

// Backups of the caller's workspace, newest first. Deleted backups are left out.
export async function listWorkspaceBackups(ctx: Ctx) {
  await requirePermission(ctx, "backup", "read");
  return getScopedDb(ctx).workspaceBackup.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: BACKUP_SELECT,
  });
}
