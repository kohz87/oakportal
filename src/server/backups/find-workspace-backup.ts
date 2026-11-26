import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { BACKUP_SELECT } from "./backup-select";

// One backup of the caller's workspace that has not been deleted. Other workspaces' ids read as not found.
export async function findWorkspaceBackup(ctx: Ctx, backupId: string) {
  const row = await getScopedDb(ctx).workspaceBackup.findFirst({
    where: { id: backupId, deletedAt: null },
    select: BACKUP_SELECT,
  });
  if (!row) throw new NotFoundError("Backup not found");
  return row;
}
