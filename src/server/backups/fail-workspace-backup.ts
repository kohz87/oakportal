import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { BACKUP_SELECT } from "./backup-select";

// Marks a backup FAILED with a message a person can read, and records the attempt in the audit log.
export async function failWorkspaceBackup(ctx: Ctx, backupId: string, message: string) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.workspaceBackup.update({
      where: { id: backupId },
      data: { status: "FAILED", currentStep: null, errorMessage: message, completedAt: new Date() },
      select: BACKUP_SELECT,
    });
    await writeAudit(tx, ctx, {
      action: "BACKUP_FAILED",
      resource: "backup",
      resourceId: backupId,
      summary: "A backup could not be finished",
    });
    return row;
  });
}
