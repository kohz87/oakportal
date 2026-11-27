import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { BackupLockRecord } from "@/lib/backup/lock/backup-lock-record";
import { verifyBackupPassword } from "@/lib/backup/lock/verify-backup-password";
import { takePasswordCheck } from "./take-password-check";

// Changing or removing the lock needs the password that is set now. Refuses when none is set. Rate limited.
export async function assertCurrentPassword(ctx: Ctx, record: BackupLockRecord | null, password: string): Promise<void> {
  if (!record) throw new ValidationError("No backup password is set.");
  await takePasswordCheck(ctx, "lock");
  if (!(await verifyBackupPassword(password, record.verifier))) {
    throw new ValidationError("The current backup password is wrong.");
  }
}
