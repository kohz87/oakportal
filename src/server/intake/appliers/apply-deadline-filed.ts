import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { filedByNote } from "@/lib/deadlines/filed-by-note";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { closeDeadlineSchema } from "@/server/deadlines/schemas";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { DEADLINE_PROOF_KEY, DEADLINE_STATUS_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

const STALE = "This deadline is no longer open, or its due date changed after the proposal was made. Propose the change again.";

// Closes the deadline with the proof the approver accepted, as the approving person. Both the completion (which must be
// COMPLETED) and its proof must be accepted. The check and the close share one transaction: the update only matches while
// the deadline is still open with the due day the proposal named.
export async function applyDeadlineFiled(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const deadlineId = readChangeValue(proposal.changes, "deadlineId");
  const fromDueDay = readChangeValue(proposal.changes, "fromDueDay");
  const status = readAcceptedValue(fields, DEADLINE_STATUS_KEY);
  const proofNote = readAcceptedValue(fields, DEADLINE_PROOF_KEY);
  if (typeof deadlineId !== "string" || typeof fromDueDay !== "string") {
    throw new AppError("This deadline proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  if (status === undefined || typeof proofNote !== "string") {
    throw new ValidationError("Accept the completion and its proof together.");
  }
  if (status !== "COMPLETED") throw new ValidationError("Only a completed status can be applied to a deadline.");
  const data = parseOrThrow(closeDeadlineSchema, { deadlineId, proofNote });
  await requirePermission(ctx, "deadlines", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.deadlineOccurrence.findFirst({ where: { id: deadlineId } });
    if (!row) throw new NotFoundError("Deadline not found.");
    if (row.status !== "OPEN" || row.operativeDueDate.toISOString().slice(0, 10) !== fromDueDay) throw new ConflictError(STALE);
    const claimed = await tx.deadlineOccurrence.updateMany({
      where: { id: deadlineId, status: "OPEN", operativeDueDate: row.operativeDueDate },
      data: { status: "COMPLETED", completedAt: new Date(), completedById: ctx.userId, closedProofNote: filedByNote(row.filingResponsibility, row.filingProviderName, data.proofNote) },
    });
    if (claimed.count !== 1) throw new ConflictError(STALE);
    await writeAudit(tx, ctx, {
      action: "DEADLINE_CLOSED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Marked " + row.milestoneKey + " deadline as filed with proof",
      before: { status: row.status },
      after: { status: "COMPLETED", closedProofFileId: null, hasProofNote: true },
    });
  });
}
