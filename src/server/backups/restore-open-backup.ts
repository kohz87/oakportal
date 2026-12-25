import type { Ctx } from "@/lib/ctx/types";
import { runAsRestoreWriter } from "@/lib/db/run-as-restore-writer";
import { ConflictError } from "@/lib/errors";
import { clearRestoreMarker } from "@/lib/backup/restore/clear-restore-marker";
import { executeRestore } from "@/lib/backup/restore/execute-restore";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";
import { setRestoreMarker } from "@/lib/backup/restore/set-restore-marker";
import { logger } from "@/lib/log/logger";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { createWorkspaceBackup } from "./create-workspace-backup";
import { findWorkspaceBackup } from "./find-workspace-backup";
import type { OpenBackup } from "./lock/open-backup-for-restore";
import { readBackupForRestore } from "./read-backup-for-restore";

const SAFETY_NAME_MAX = 120;

// The restore itself, once the backup is open. Only restoreWorkspaceBackup calls it: that checks the person, the permission, the typed
// word and the password, describes the order of the steps, and closes the file.
export async function restoreOpenBackup(ctx: Ctx, backupId: string, backup: OpenBackup): Promise<RestoreReport> {
  const row = await findWorkspaceBackup(ctx, backupId);
  const name = row.name ?? row.id;
  // Every refusal that can be known from the file comes before anything changes (no marker, no safety backup).
  const { archive, upgrade } = await readBackupForRestore(ctx, backup);
  const lock = await acquireInstallImportLock();
  if (lock === null) throw new ConflictError("An import, a restore or a preview is running. Wait for it to finish, then try again.");
  try {
    await setRestoreMarker(ctx.workspaceId);
    return await runAsRestoreWriter(ctx.workspaceId, async () => {
      const safetyName = ("Before restore of " + name).slice(0, SAFETY_NAME_MAX);
      const safety = await createWorkspaceBackup(ctx, { name: safetyName, backupType: "MANUAL" });
      if (safety.status !== "COMPLETED") {
        throw new ConflictError("The safety backup of the current data could not be made, so nothing was restored. " + (safety.errorMessage ?? ""));
      }
      return executeRestore(ctx, { archive, entries: backup.entries, backup: { id: row.id, name }, safety: { id: safety.id, name: safetyName }, upgrade });
    });
  } finally {
    try {
      await clearRestoreMarker(ctx.workspaceId);
    } catch (err) {
      logger.error("The restoring marker could not be cleared", { workspaceId: ctx.workspaceId, reason: err instanceof Error ? err.message : "unknown" });
    }
    await lock.release();
  }
}
