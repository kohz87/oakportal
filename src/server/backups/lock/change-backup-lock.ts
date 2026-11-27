import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "@/server/backups/assert-backup-writer";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { createLockMaterial } from "@/lib/backup/lock/create-lock-material";
import { wrapKeyEncryptionKey } from "@/lib/backup/lock/wrap-key-encryption-key";
import { commitBackupLock } from "@/lib/backup/lock/commit-backup-lock";
import { assertCurrentPassword } from "./assert-current-password";
import { changeBackupLockSchema } from "./lock-schemas";
import type { BackupLockStatus } from "./get-backup-lock-status";

// Replaces the backup password. Needs the current one. New backups use the new password; earlier files keep theirs.
export async function changeBackupLock(ctx: Ctx, input: unknown): Promise<BackupLockStatus> {
  const data = parseOrThrow(changeBackupLockSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "update");
  const record = await readBackupLock();
  await assertCurrentPassword(ctx, record, data.currentPassword);
  const material = await createLockMaterial(data.newPassword);
  const changedAt = new Date();
  await commitBackupLock(
    ctx,
    {
      passwordVerifier: material.verifier,
      lockSalt: material.lockSalt.toString("base64"),
      wrappedKeyCiphertext: wrapKeyEncryptionKey(material.kek),
      scryptLogN: material.kdf.logN,
      scryptR: material.kdf.r,
      scryptP: material.kdf.p,
      passwordUpdatedAt: changedAt,
    },
    {
      action: "BACKUP_LOCK_CHANGED",
      resource: "backup",
      resourceId: "backup-lock",
      summary: "Backup password changed. Earlier backups keep the password they were made with.",
    },
    record?.verifier ?? null,
  );
  return { locked: true, changedAt };
}
