import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { cronToSchedule } from "@/lib/backup/schedule/cron-to-schedule";
import { nextBackupRun } from "@/lib/backup/schedule/next-backup-run";
import { logger } from "@/lib/log/logger";
import { createWorkspaceBackup } from "./create-workspace-backup";
import { pruneWorkspaceBackups } from "./prune-workspace-backups";

export type ScheduleRunOutcome = "not-due" | "ran";

// Runs the workspace's schedule if it is due: one scheduled backup, pruning to the keep count, then the next run time.
// The system ctx needs the backup grants (see BACKUP_SYSTEM_GRANTS).
export async function runDueBackupSchedule(ctx: Ctx, now: Date): Promise<ScheduleRunOutcome> {
  const scoped = getScopedDb(ctx);
  const schedule = await scoped.backupSchedule.findFirst({
    where: { isEnabled: true, nextRunAt: { lte: now } },
  });
  if (!schedule) return "not-due";
  const stored = cronToSchedule(schedule.cronPattern);
  let backupId: string | null = null;
  let error: string | null = null;
  try {
    const row = await createWorkspaceBackup(ctx, { backupType: "SCHEDULED" });
    if (row.status === "COMPLETED") {
      backupId = row.id;
      await pruneWorkspaceBackups(ctx, schedule.maxBackups);
    } else {
      error = row.errorMessage ?? "The scheduled backup failed.";
    }
  } catch (err) {
    logger.error("Scheduled backup failed", { reason: err instanceof Error ? err.message : "unknown" });
    error = "The scheduled backup could not be run. See the server log.";
  }
  const next = stored
    ? nextBackupRun(stored.frequency, stored, now)
    : null;
  await scoped.backupSchedule.update({
    where: { id: schedule.id },
    data: {
      lastRunAt: now,
      lastBackupId: backupId ?? schedule.lastBackupId,
      lastError: error,
      consecutiveFailures: error ? { increment: 1 } : 0,
      nextRunAt: next,
      isEnabled: next !== null,
    },
  });
  return "ran";
}
