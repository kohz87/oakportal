import { backupRunLock } from "@/lib/backup/backup-run-lock";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { logger } from "@/lib/log/logger";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "./assert-backup-writer";
import { backupErrorMessage } from "./backup-error-message";
import { BACKUP_SELECT } from "./backup-select";
import { createBackupSchema } from "./schemas";
import { defaultBackupName } from "./default-backup-name";
import { failWorkspaceBackup } from "./fail-workspace-backup";
import { finishWorkspaceBackup } from "./finish-workspace-backup";
import { writeBackupFile } from "./write-backup-file";

// Makes a backup of the caller's workspace: every exported model as NDJSON and every stored file, streamed into one gzipped tar and
// kept as a StoredFile. When a backup password is set the file is sealed with it (a .oakbackup file); the scheduled run goes through
// here too, so it seals as well. A failure is recorded on the backup row (status FAILED), not thrown.
export async function createWorkspaceBackup(ctx: Ctx, input: unknown = {}) {
  const data = parseOrThrow(createBackupSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "create");
  const backup = { id: newId(), createdAt: new Date() };
  const run = await withAdvisoryLock(backupRunLock(backup.id), async () => {
    await getScopedDb(ctx).workspaceBackup.create({
      data: {
        ...backup,
        workspaceId: ctx.workspaceId,
        name: data.name?.trim() || defaultBackupName(backup.createdAt),
        backupType: data.backupType ?? "MANUAL",
        status: "IN_PROGRESS",
        currentStep: "Collecting records",
        createdById: ctx.userId,
      },
      select: BACKUP_SELECT,
    });
    try {
      return await finishWorkspaceBackup(ctx, backup.id, await writeBackupFile(ctx, backup));
    } catch (err) {
      logger.error("Workspace backup failed", {
        backupId: backup.id,
        reason: err instanceof Error ? err.message : "unknown error",
      });
      return failWorkspaceBackup(ctx, backup.id, backupErrorMessage(err));
    }
  });
  if (!run.ran) throw new Error("The lock of a new backup was already taken.");
  return run.value;
}
