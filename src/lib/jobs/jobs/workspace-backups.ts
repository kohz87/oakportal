import { failInterruptedBackups } from "@/lib/backup/fail-interrupted-backups";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { logger } from "@/lib/log/logger";
import { BACKUP_SYSTEM_GRANTS } from "@/server/backups/backup-system-grants";
import { runDueBackupSchedule } from "@/server/backups/run-due-backup-schedule";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Runs every workspace backup schedule that is due. Each workspace runs under a system ctx with only the backup
// grants. One workspace failing is logged and does not stop the others; when every due backup failed the job
// fails. Registered every 15 minutes in register-core-jobs.ts.
export async function workspaceBackupsJob(jobCtx?: JobContext): Promise<string> {
  // First, so a backup that a restore cut off does not stay "In progress" until the next server start.
  await failInterruptedBackups();
  const now = new Date();
  // Raw read on purpose: a job looks across every workspace for due schedules. Each run is then scoped.
  const due = await db.backupSchedule.findMany({
    where: { isEnabled: true, nextRunAt: { lte: now } },
    select: { workspaceId: true },
  });
  let ran = 0;
  let failed = 0;
  for (const { workspaceId } of due) {
    try {
      const ctx = makeSystemCtx(workspaceId, "Scheduled backup", BACKUP_SYSTEM_GRANTS);
      const outcome = await runDueBackupSchedule(ctx, now);
      if (outcome === "ran") ran++;
      if (outcome === "failed") failed++;
    } catch (err) {
      failed++;
      jobCtx?.log.error("scheduled backup failed for a workspace", { workspaceId });
      logger.error("Scheduled backup job error", { reason: err instanceof Error ? err.message : "unknown" });
    }
  }
  jobCtx?.log.info("workspace backups checked", { due: due.length, ran, failed });
  return jobResult("Backed up " + ran + " of " + due.length + " due workspaces, " + failed + " failed", ran, failed);
}
