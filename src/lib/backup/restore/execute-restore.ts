import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import type { TarStreamEntry } from "../tar/tar-types";
import { placeRestoreFiles, type PlacedFiles } from "./place-restore-files";
import { planRestoreFiles } from "./plan-restore-files";
import { planRestoreSteps } from "./plan-restore-steps";
import { removeStoredFiles } from "./remove-stored-files";
import { replaceDamagedFiles } from "./replace-damaged-files";
import type { RestoreArchive, RestoreReport, RowUpgrade } from "./restore-types";
import { runRestoreTransaction } from "./run-restore-transaction";
import { undoPlacedFiles } from "./undo-placed-files";

export interface ExecuteRestoreInput {
  archive: RestoreArchive;
  // Reads the backup from its start; the files are taken from here.
  entries: () => AsyncIterable<TarStreamEntry>;
  backup: { id: string; name: string };
  safety: { id: string; name: string };
  upgrade?: RowUpgrade | null;
}

// Replaces the workspace's records and stored files with the backup's. The caller has already checked permission, password,
// schema and the install lock, and has taken the safety backup. Order: put the backup's missing files on disk (additive) and
// write the ones that replace a damaged file beside it, run the one database transaction, then swap those in and remove the files the
// restore no longer uses. If anything up to the transaction fails, nothing changed: the files just written are taken away again.
export async function executeRestore(ctx: Ctx, input: ExecuteRestoreInput): Promise<RestoreReport> {
  let placed: PlacedFiles = { put: [], waiting: [] };
  try {
    const plan = await planRestoreSteps(db);
    const wanted = await planRestoreFiles(ctx.workspaceId, input.archive);
    placed = await placeRestoreFiles(wanted.files, input.entries);
    const { report, oldKeys } = await runRestoreTransaction(ctx, { ...input, plan });
    report.notices.push(...(await replaceDamagedFiles(placed.waiting)));
    const removed = await removeStoredFiles(oldKeys);
    if (removed < oldKeys.length) {
      report.notices.push((oldKeys.length - removed) + " old stored files could not be removed from disk and were left in place.");
    }
    if (wanted.templateFiles > 0) report.notices.push(wanted.templateFiles + " Word template files were put back.");
    return { ...report, filesRemoved: removed };
  } catch (err) {
    await undoPlacedFiles(placed);
    if (err instanceof AppError) throw err;
    logger.error("Workspace restore failed", { backupId: input.backup.id, reason: err instanceof Error ? err.message : "unknown" });
    throw new AppError(
      'The restore failed and nothing was changed. Your data from just before is in the safety backup "' + input.safety.name + '". The reason is in the server log.',
      "RESTORE_FAILED",
      500,
    );
  }
}
