import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ValidationError } from "@/lib/errors";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { BACKUP_START_KEY, BACKUP_STARTED_ACTION } from "./agency-field-keys";
import { assertApproverMay } from "./assert-approver-may";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Starts a backup as the approving person (needs backup:create). The service records a failure on the backup row instead of
// throwing, so it is checked here: a failed backup throws, which keeps the item in the inbox. The audit row is written only after
// success, and a repeat apply of an item that already ran finds it and does nothing.
export async function applyStartBackup(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "backup", "create", "the backup create permission");
  if (readAcceptedValue(fields, BACKUP_START_KEY) === undefined) {
    throw new ValidationError("Accept the backup to start it.");
  }
  const scoped = getScopedDb(ctx);
  const done = await scoped.auditLog.findFirst({ where: { proposalId: proposal.id, action: BACKUP_STARTED_ACTION }, select: { id: true } });
  if (done) return;
  const name = readChangeValue(proposal.changes, "name");
  const row = await createWorkspaceBackup(ctx, { name: typeof name === "string" && name !== "" ? name : undefined });
  if (row.status === "FAILED") {
    throw new AppError("The backup failed. It stays in the inbox; check Setup > Backup.", "BACKUP_FAILED", 422);
  }
  await scoped.$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: BACKUP_STARTED_ACTION,
      resource: "backup",
      resourceId: row.id,
      summary: "Took a workspace backup from an approved proposal",
      proposalId: proposal.id,
      after: { backupId: row.id },
    }),
  );
}
