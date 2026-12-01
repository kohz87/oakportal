import { toInputJson } from "@/lib/db/to-input-json";
import { buildWorkspaceArchive } from "./build-workspace-archive";
import { backupFileName } from "@/lib/backup/backup-file-name";
import { BACKUP_MIME_TYPE } from "@/lib/backup/backup-format";
import { LOCKED_BACKUP_MIME_TYPE } from "@/lib/backup/lock/lock-constants";
import { gzipBytes } from "@/lib/backup/gzip-bytes";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "./assert-backup-writer";
import { backupErrorMessage } from "./backup-error-message";
import { BACKUP_SELECT } from "./backup-select";
import { createBackupSchema } from "./schemas";
import { defaultBackupName } from "./default-backup-name";
import { failWorkspaceBackup } from "./fail-workspace-backup";
import { finishWorkspaceBackup } from "./finish-workspace-backup";
import { missingFilesWarning } from "./missing-files-warning";
import { missingTemplateFilesWarning } from "./missing-template-files-warning";
import { sealBackupBytes } from "./lock/seal-backup-bytes";
import { readSchemaMigration } from "./read-schema-migration";

// Makes a backup of the caller's workspace: every exported model as NDJSON and every stored file, packed into one
// gzipped tar and kept as a StoredFile. When a backup password is set the tar is sealed with it (a .oakbackup file);
// the scheduled run goes through here too, so it seals as well. A failure is recorded on the backup row (status FAILED), not thrown.
export async function createWorkspaceBackup(ctx: Ctx, input: unknown = {}) {
  const data = parseOrThrow(createBackupSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "create");
  const createdAt = new Date();
  const name = data.name?.trim() || defaultBackupName(createdAt);
  const pending = await getScopedDb(ctx).workspaceBackup.create({
    data: {
      workspaceId: ctx.workspaceId,
      name,
      backupType: data.backupType ?? "MANUAL",
      status: "IN_PROGRESS",
      currentStep: "Collecting records",
      createdById: ctx.userId,
    },
    select: BACKUP_SELECT,
  });
  try {
    const built = await buildWorkspaceArchive(ctx, {
      createdAt,
      schemaMigration: await readSchemaMigration(ctx),
    });
    const sealed = await sealBackupBytes(gzipBytes(built.archive));
    const gzipped = sealed.bytes;
    const plainName = backupFileName(createdAt);
    const stored = await storeFile(ctx, {
      name: sealed.locked ? plainName.replace(/\.tar\.gz$/, ".oakbackup") : plainName,
      mimeType: sealed.locked ? LOCKED_BACKUP_MIME_TYPE : BACKUP_MIME_TYPE,
      bytes: gzipped,
    });
    return await finishWorkspaceBackup(ctx, pending.id, {
      storedFileId: stored.id,
      manifest: toInputJson(built.manifest),
      dataBytes: built.dataBytes,
      fileBytes: built.fileBytes,
      totalBytes: gzipped.byteLength,
      filesCount: built.manifest.files.length,
      missingFiles: built.manifest.missingFiles,
      warning: [missingFilesWarning(built.manifest.missingFiles.length), missingTemplateFilesWarning(built.manifest.missingTemplateFiles.length)].filter((line) => line !== null).join(" ") || null,
    });
  } catch (err) {
    logger.error("Workspace backup failed", {
      backupId: pending.id,
      reason: err instanceof Error ? err.message : "unknown error",
    });
    return failWorkspaceBackup(ctx, pending.id, backupErrorMessage(err));
  }
}
