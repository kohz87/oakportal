import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { nextBackupRun } from "@/lib/backup/schedule/next-backup-run";
import { parseTimeOfDay } from "@/lib/backup/schedule/parse-time-of-day";
import { scheduleToCron } from "@/lib/backup/schedule/schedule-to-cron";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "./assert-backup-writer";
import { saveBackupScheduleSchema } from "./schemas";

// Saves the scheduled backup settings for the workspace. The next run is worked out here, in Singapore time.
export async function saveBackupSchedule(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveBackupScheduleSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "update");
  const time = parseTimeOfDay(data.time);
  if (!time) throw new Error("Schedule time was validated but could not be read.");
  const cronPattern = scheduleToCron(data.frequency, time);
  const nextRunAt = data.enabled ? nextBackupRun(data.frequency, time, new Date()) : null;
  const scoped = getScopedDb(ctx);
  return scoped.$transaction(async (tx) => {
    const existing = await tx.backupSchedule.findFirst({ where: {}, select: { id: true } });
    const values = { cronPattern, isEnabled: data.enabled, maxBackups: data.keep, nextRunAt, lastError: null, consecutiveFailures: 0 };
    const row = existing
      ? await tx.backupSchedule.update({ where: { id: existing.id }, data: values })
      : await tx.backupSchedule.create({ data: { ...values, workspaceId: ctx.workspaceId } });
    await writeAudit(tx, ctx, {
      action: "BACKUP_SCHEDULE_SAVED",
      resource: "backup",
      resourceId: row.id,
      summary: data.enabled ? "Scheduled backups " + data.frequency.toLowerCase() : "Scheduled backups turned off",
      after: { cronPattern, enabled: data.enabled, keep: data.keep },
    });
    return row;
  });
}
