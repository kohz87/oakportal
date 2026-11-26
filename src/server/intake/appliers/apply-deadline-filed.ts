import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, AppError, ValidationError } from "@/lib/errors";
import { closeDeadline } from "@/server/deadlines/close-deadline";
import { findDeadlineOrThrow } from "@/server/deadlines/find-deadline-or-throw";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { DEADLINE_PROOF_KEY, DEADLINE_STATUS_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Closes the deadline with the proof the approver accepted, as the approving person. Both the completion and its proof must be
// accepted. Refuses when the deadline is no longer open or its due day moved since the proposal.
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
  const row = await findDeadlineOrThrow(getScopedDb(ctx), deadlineId);
  if (row.status !== "OPEN") throw new ConflictError("Only an open deadline can be closed.");
  if (row.operativeDueDate.toISOString().slice(0, 10) !== fromDueDay) {
    throw new ConflictError("This deadline's due date changed after the proposal was made. Propose the change again.");
  }
  await closeDeadline(ctx, { deadlineId, proofNote });
}
