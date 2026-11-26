import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "@/server/backups/assert-backup-writer";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { commitBackupLock } from "@/lib/backup/lock/commit-backup-lock";
import { assertCurrentPassword } from "./assert-current-password";
import { removeBackupLockSchema } from "./lock-schemas";
import type { BackupLockStatus } from "./get-backup-lock-status";

// Removes the lock. Needs the current password. New backups are plain; earlier locked files still need their password.
export async function removeBackupLock(ctx: Ctx, input: unknown): Promise<BackupLockStatus> {
  const data = parseOrThrow(removeBackupLockSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "update");
  await assertCurrentPassword(await readBackupLock(), data.currentPassword);
  await commitBackupLock(
    ctx,
    { passwordVerifier: null, lockSalt: null, wrappedKeyCiphertext: null, passwordUpdatedAt: new Date() },
    {
      action: "BACKUP_LOCK_REMOVED",
      resource: "backup",
      resourceId: "backup-lock",
      summary: "Backup password removed. New backups are not locked. Earlier locked backups still need their password.",
    },
  );
  return { locked: false, changedAt: new Date() };
}
