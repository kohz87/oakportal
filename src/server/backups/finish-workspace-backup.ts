import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { BACKUP_SELECT } from "./backup-select";

export interface FinishedBackupValues {
  storedFileId: string;
  manifest: Prisma.InputJsonValue;
  dataBytes: number;
  fileBytes: number;
  totalBytes: number;
  filesCount: number;
  // Shown on the backup row when the backup finished but something was left out.
  warning?: string | null;
  missingFiles?: { storedFileId: string; key: string }[];
}

// Marks a backup COMPLETED and records its audit entry in the same transaction.
export async function finishWorkspaceBackup(ctx: Ctx, backupId: string, values: FinishedBackupValues) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.workspaceBackup.update({
      where: { id: backupId },
      data: {
        status: "COMPLETED",
        progress: 100,
        currentStep: null,
        storedFileId: values.storedFileId,
        manifestJson: values.manifest,
        databaseSizeBytes: BigInt(values.dataBytes),
        filesSizeBytes: BigInt(values.fileBytes),
        totalSizeBytes: BigInt(values.totalBytes),
        filesCount: values.filesCount,
        completedAt: new Date(),
        errorMessage: values.warning ?? null,
        errorDetails: values.missingFiles && values.missingFiles.length > 0 ? { missingFiles: values.missingFiles } : undefined,
      },
      select: BACKUP_SELECT,
    });
    await writeAudit(tx, ctx, {
      action: "BACKUP_CREATED",
      resource: "backup",
      resourceId: backupId,
      summary: "Created backup " + (row.name ?? backupId),
      after: { files: values.filesCount, totalBytes: values.totalBytes, missingFiles: values.missingFiles?.length ?? 0 },
    });
    return row;
  });
}
