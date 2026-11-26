import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";

export type BackupLockStatus = { locked: boolean; changedAt: Date | null };

// Whether a backup password is set, and when it last changed. Never returns the verifier or the key.
export async function getBackupLockStatus(ctx: Ctx): Promise<BackupLockStatus> {
  await requirePermission(ctx, "backup", "read");
  const record = await readBackupLock();
  return { locked: record !== null, changedAt: record?.changedAt ?? null };
}
