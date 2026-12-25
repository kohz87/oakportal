import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { writeAudit } from "@/lib/audit/write-audit";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { BACKUP_SELECT } from "./backup-select";
import { missingFilesWarning } from "./missing-files-warning";
import { missingTemplateFilesWarning } from "./missing-template-files-warning";
import { removeBackupBytes } from "./remove-backup-bytes";
import type { BackupFile } from "./write-backup-file";

// Records the written file and marks the backup COMPLETED, with its audit entry, in one transaction, so a stored file that is a backup
// always belongs to its backup row (a later backup would otherwise pack it as an ordinary file). If that fails the file is removed.
export async function finishWorkspaceBackup(ctx: Ctx, backupId: string, file: BackupFile) {
  const { files, missingFiles, missingTemplateFiles } = file.manifest;
  const warnings = [missingFilesWarning(missingFiles), missingTemplateFilesWarning(missingTemplateFiles.length)].filter((line) => line !== null);
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      await tx.storedFile.create({
        data: {
          id: backupId, // The storage key is built from it, as every stored file's key is from its id.
          workspaceId: ctx.workspaceId,
          storageKey: file.storageKey,
          name: file.name,
          mimeType: file.mimeType,
          sizeBytes: file.sizeBytes,
          sha256: file.sha256,
          provider: getStorageProvider().id,
          createdById: ctx.userId,
        },
      });
      const row = await tx.workspaceBackup.update({
        where: { id: backupId, status: "IN_PROGRESS" }, // Not one that was closed as interrupted meanwhile.
        data: {
          status: "COMPLETED",
          progress: 100,
          currentStep: null,
          storedFileId: backupId,
          manifestJson: toInputJson(file.manifest),
          databaseSizeBytes: BigInt(file.dataBytes),
          filesSizeBytes: BigInt(file.fileBytes),
          totalSizeBytes: BigInt(file.sizeBytes),
          filesCount: files.length,
          completedAt: new Date(),
          errorMessage: warnings.join(" ") || null,
          errorDetails: missingFiles.length > 0 ? { missingFiles } : undefined,
        },
        select: BACKUP_SELECT,
      });
      await writeAudit(tx, ctx, {
        action: "BACKUP_CREATED",
        resource: "backup",
        resourceId: backupId,
        summary: "Created backup " + (row.name ?? backupId),
        after: { files: files.length, totalBytes: file.sizeBytes, missingFiles: missingFiles.length },
      });
      return row;
    });
  } catch (err) {
    await removeBackupBytes(file.storageKey);
    throw err;
  }
}
