import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { BACKUP_SELECT } from "./backup-select";

// Marks an unfinished backup FAILED with a message a person can read, and records the attempt in the audit log. A backup that has
// already ended is left as it is. Returns the row as it now stands.
export async function failWorkspaceBackup(ctx: Ctx, backupId: string, message: string) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const failed = await tx.workspaceBackup.updateMany({
      where: { id: backupId, status: { in: ["PENDING", "IN_PROGRESS"] } },
      data: { status: "FAILED", currentStep: null, errorMessage: message, completedAt: new Date() },
    });
    if (failed.count > 0) {
      await writeAudit(tx, ctx, {
        action: "BACKUP_FAILED",
        resource: "backup",
        resourceId: backupId,
        summary: "A backup could not be finished",
      });
    }
    return tx.workspaceBackup.findFirstOrThrow({ where: { id: backupId }, select: BACKUP_SELECT });
  });
}
