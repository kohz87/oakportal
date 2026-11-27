import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "@/server/backups/assert-backup-writer";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { createLockMaterial } from "@/lib/backup/lock/create-lock-material";
import { wrapKeyEncryptionKey } from "@/lib/backup/lock/wrap-key-encryption-key";
import { commitBackupLock } from "@/lib/backup/lock/commit-backup-lock";
import { setBackupLockSchema } from "./lock-schemas";
import type { BackupLockStatus } from "./get-backup-lock-status";

// Sets the backup password for the first time. Only the verifier, the sealed key and the scrypt settings are stored. Later
// backups are locked. The write only matches while no password is set, so two people setting one at once cannot both win.
export async function setBackupLock(ctx: Ctx, input: unknown): Promise<BackupLockStatus> {
  const data = parseOrThrow(setBackupLockSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "update");
  const record = await readBackupLock();
  if (record) throw new ConflictError("A backup password is already set. Change it instead.");
  const material = await createLockMaterial(data.password);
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
      action: "BACKUP_LOCK_SET",
      resource: "backup",
      resourceId: "backup-lock",
      summary: "Backup password set. New backups are locked with it.",
    },
    null,
  );
  return { locked: true, changedAt };
}
