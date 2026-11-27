import type { Ctx } from "@/lib/ctx/types";
import type { AuditInput } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import type { BackupLockValues } from "./backup-lock-record";
import { writeAuditInAllWorkspaces } from "./write-audit-in-all-workspaces";

export const LOCK_CHANGED_MESSAGE = "The backup password was changed by someone else a moment ago. Check the current state and try again.";

// Writes the lock values and the audit entries in one transaction, as a conditional update: it only matches while the
// stored verifier is still the one the caller checked (null when no password was set), so two people acting at once cannot
// both succeed and silently replace each other. The lock covers every workspace, so every workspace gets an audit entry
// and each Admin sees the change. The audit input must never carry the password, the verifier or the wrapped key.
export async function commitBackupLock(
  ctx: Ctx,
  values: BackupLockValues,
  audit: AuditInput,
  expectedVerifier: string | null,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.backupSettings.createMany({ data: [{ id: "default" }], skipDuplicates: true });
    const done = await tx.backupSettings.updateMany({
      where: { id: "default", passwordVerifier: expectedVerifier },
      data: values,
    });
    if (done.count !== 1) throw new ConflictError(LOCK_CHANGED_MESSAGE);
    await writeAuditInAllWorkspaces(tx, ctx, audit);
  });
}
