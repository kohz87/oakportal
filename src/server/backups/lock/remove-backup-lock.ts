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
  const record = await readBackupLock();
  await assertCurrentPassword(ctx, record, data.currentPassword);
  const changedAt = new Date();
  await commitBackupLock(
    ctx,
    {
      passwordVerifier: null,
      lockSalt: null,
      wrappedKeyCiphertext: null,
      scryptLogN: null,
      scryptR: null,
      scryptP: null,
      passwordUpdatedAt: changedAt,
    },
    {
      action: "BACKUP_LOCK_REMOVED",
      resource: "backup",
      resourceId: "backup-lock",
      summary: "Backup password removed. New backups are not locked. Earlier locked backups still need their password.",
    },
    record?.verifier ?? null,
  );
  return { locked: false, changedAt };
}
