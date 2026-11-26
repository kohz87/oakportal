import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { deleteWorkspaceBackup } from "./delete-workspace-backup";

// Deletes scheduled backups beyond the newest `keep`. Manual backups are never pruned. Used after each scheduled run.
export async function pruneWorkspaceBackups(ctx: Ctx, keep: number): Promise<number> {
  const completed = await getScopedDb(ctx).workspaceBackup.findMany({
    where: { deletedAt: null, status: "COMPLETED", backupType: "SCHEDULED" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  const surplus = completed.slice(Math.max(keep, 1));
  for (const row of surplus) {
    await deleteWorkspaceBackup(ctx, { backupId: row.id });
  }
  return surplus.length;
}
