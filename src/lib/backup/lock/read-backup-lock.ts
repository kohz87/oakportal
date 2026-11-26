import { db } from "@/lib/db/client";
import type { BackupLockRecord } from "./backup-lock-record";

// The lock on the whole install (BackupSettings, id "default"), or null when no password is set.
// Raw client on purpose: BackupSettings is not workspace-scoped (see CONTRACTS section 2).
export async function readBackupLock(): Promise<BackupLockRecord | null> {
  const row = await db.backupSettings.findUnique({
    where: { id: "default" },
    select: { passwordVerifier: true, lockSalt: true, wrappedKeyCiphertext: true, passwordUpdatedAt: true },
  });
  if (!row?.passwordVerifier || !row.lockSalt) return null;
  return {
    verifier: row.passwordVerifier,
    lockSalt: Buffer.from(row.lockSalt, "base64"),
    wrappedKey: row.wrappedKeyCiphertext,
    changedAt: row.passwordUpdatedAt,
  };
}
