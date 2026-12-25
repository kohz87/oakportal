import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { isAdvisoryLockHeld } from "@/lib/jobs/is-advisory-lock-held";
import { logger } from "@/lib/log/logger";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { partKey } from "@/lib/storage/part-key";
import { backupStorageKey } from "@/server/backups/backup-storage-key";
import { failWorkspaceBackup } from "@/server/backups/fail-workspace-backup";
import { backupRunLock } from "./backup-run-lock";

export const INTERRUPTED_MESSAGE = "This backup was cut off before it was finished: the server stopped, or a restore was started.";

// Marks every backup that is still "In progress" and that nobody is making any more as failed, and removes what it had written: its
// server stopped, or a restore made the workspace read-only before it could be recorded. A running backup holds its
// lock (backupRunLock) until it has ended, so one that runs now, here or in another process, is left alone. Returns how many it marked.
export async function failInterruptedBackups(): Promise<number> {
  // Raw read on purpose: this looks across every workspace. Each change is then scoped.
  const open = await db.workspaceBackup.findMany({
    where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
    select: { id: true, workspaceId: true, createdAt: true },
  });
  let marked = 0;
  for (const backup of open) {
    try {
      if (await isAdvisoryLockHeld(backupRunLock(backup.id))) continue;
      const row = await failWorkspaceBackup(makeSystemCtx(backup.workspaceId, "Backup clean-up", []), backup.id, INTERRUPTED_MESSAGE);
      if (row.status !== "FAILED") continue;
      marked++;
      for (const locked of [false, true]) {
        const { key } = backupStorageKey(backup, locked);
        await getStorageProvider().remove(partKey(key));
        // Complete, but the server stopped before it was recorded.
        await getStorageProvider().remove(key);
      }
    } catch (err) {
      logger.error("An interrupted backup could not be closed", { backupId: backup.id, reason: err instanceof Error ? err.message : "unknown" });
    }
  }
  return marked;
}
