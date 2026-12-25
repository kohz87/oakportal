import { leftOutCount } from "@/lib/backup/left-out-count";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { buildBackupNotices } from "./build-backup-notices";
import type { SystemNotice } from "./build-system-notices";

// The backup notices for people who may manage backups (backup:update). Everyone else gets none.
export async function loadBackupNotices(ctx: Ctx, { onBackupPage = false }: { onBackupPage?: boolean } = {}): Promise<SystemNotice[]> {
  if (!(await hasPermission(ctx, "backup", "update"))) return [];
  const scoped = getScopedDb(ctx);
  const finished = { where: { status: "COMPLETED", deletedAt: null }, orderBy: { createdAt: "desc" }, select: { createdAt: true, manifestJson: true } } as const;
  const [schedule, last] = await Promise.all([
    scoped.backupSchedule.findFirst({ select: { isEnabled: true, cronPattern: true, nextRunAt: true, lastError: true } }),
    scoped.workspaceBackup.findFirst(finished),
  ]);
  const leftOut = leftOutCount(last?.manifestJson);
  // The other lists of files are read only when the last backup left something out.
  const whole = leftOut > 0 ? (await scoped.workspaceBackup.findMany(finished)).find((row) => leftOutCount(row.manifestJson) === 0) : last;
  return buildBackupNotices({ schedule, lastGoodAt: last?.createdAt ?? null, leftOut, lastWholeAt: whole?.createdAt ?? null, now: new Date(), onBackupPage });
}
