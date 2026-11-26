import type { Ctx } from "@/lib/ctx/types";
import { writeAudit, type AuditInput } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import type { BackupLockValues } from "./backup-lock-record";

// Writes the lock values and the audit entry in one transaction. The audit input must never carry the password,
// the verifier or the wrapped key.
export async function commitBackupLock(ctx: Ctx, values: BackupLockValues, audit: AuditInput): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.backupSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...values },
      update: values,
    });
    await writeAudit(tx, ctx, audit);
  });
}
