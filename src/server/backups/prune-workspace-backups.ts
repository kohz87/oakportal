import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { splitSurplusBackups } from "@/lib/backup/schedule/split-surplus-backups";
import { deleteWorkspaceBackup } from "./delete-workspace-backup";

// Deletes scheduled backups beyond the newest `keep`. Manual backups are never pruned, and neither is
// the newest backup that left no file out (splitSurplusBackups). Used after each scheduled run.
export async function pruneWorkspaceBackups(ctx: Ctx, keep: number): Promise<number> {
  const backups = await getScopedDb(ctx).workspaceBackup.findMany({
    where: { deletedAt: null, status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, backupType: true, manifestJson: true },
  });
  const { surplusIds } = splitSurplusBackups(backups, keep);
  for (const backupId of surplusIds) await deleteWorkspaceBackup(ctx, { backupId });
  return surplusIds.length;
}
