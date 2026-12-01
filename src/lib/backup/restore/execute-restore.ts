import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { planRestoreSteps } from "./plan-restore-steps";
import { removeStoredFiles } from "./remove-stored-files";
import type { RestoreArchive, RestoreReport, RowUpgrade } from "./restore-types";
import { runRestoreTransaction } from "./run-restore-transaction";
import { stageRestoreFiles } from "./stage-restore-files";
import { stageTemplateFiles } from "./stage-template-files";

export interface ExecuteRestoreInput {
  archive: RestoreArchive;
  backup: { id: string; name: string };
  safety: { id: string; name: string };
  upgrade?: RowUpgrade | null;
}

// Replaces the workspace's records and stored files with the backup's. The caller has already checked permission, password,
// schema and the install lock, and has taken the safety backup. Order: put the backup's missing files on disk (additive), run
// the one database transaction, then remove the files the restore no longer uses. If the transaction fails, nothing in the
// database changed and the files just put are taken away again.
export async function executeRestore(ctx: Ctx, input: ExecuteRestoreInput): Promise<RestoreReport> {
  const plan = await planRestoreSteps(db);
  const stored = input.archive.rows.StoredFile ?? [];
  const stagedStored = await stageRestoreFiles(ctx.workspaceId, stored, input.archive.files, input.archive.missingFileIds);
  const stagedTemplates = await stageTemplateFiles(input.archive.templateFiles ?? new Map()).catch(async (err: unknown) => {
    await removeStoredFiles(stagedStored);
    throw err;
  });
  const staged = [...stagedStored, ...stagedTemplates];
  try {
    const { report, oldKeys } = await runRestoreTransaction(ctx, { ...input, plan });
    const removed = await removeStoredFiles(oldKeys);
    if (removed < oldKeys.length) {
      report.notices.push((oldKeys.length - removed) + " old stored files could not be removed from disk and were left in place.");
    }
    if (stagedTemplates.length > 0) report.notices.push(stagedTemplates.length + " Word template files were put back.");
    return { ...report, filesRemoved: removed };
  } catch (err) {
    await removeStoredFiles(staged);
    if (err instanceof AppError) throw err;
    logger.error("Workspace restore failed", { backupId: input.backup.id, reason: err instanceof Error ? err.message : "unknown" });
    throw new AppError(
      'The restore failed and nothing was changed. Your data from just before is in the safety backup "' + input.safety.name + '". The reason is in the server log.',
      "RESTORE_FAILED",
      500,
    );
  }
}
