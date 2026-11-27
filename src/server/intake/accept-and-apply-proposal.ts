import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import type { ApplyProposalResult } from "./apply-proposal";
import { applyOutcome } from "./apply-outcome";
import { assertPersonDecision } from "./assert-person-decision";
import { isAgentWriteField } from "./is-agent-write-field";
import { refuseApply } from "./refuse-apply";
import { runAppliers } from "./run-appliers";
import { acceptAndApplySchema } from "./schemas";
import { settleProposal } from "./settle-proposal";

// The one step behind "Apply accepted changes". It takes the ids of the changes the page showed, accepts the ones still
// undecided and applies the item, all in one transaction: a refusal, or an apply that changed nothing, rolls the accepts
// and the claim back. Agent write changes (see isAgentWriteField) are never accepted here; each needs its own Accept.
// The appliers commit on their own, so the transaction stays open while they run (a long timeout covers that).
export async function acceptAndApplyProposal(ctx: Ctx, input: unknown): Promise<ApplyProposalResult> {
  const { proposalId, fieldIds } = parseOrThrow(acceptAndApplySchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      const claimed = await tx.proposal.updateMany({
        where: { id: proposalId, status: "PENDING" },
        data: { status: "APPROVED", decidedById: ctx.userId, decidedAt: new Date() },
      });
      if (claimed.count === 0) throw new ConflictError("This item was already decided.");
      const proposal = await tx.proposal.findFirst({ where: { id: proposalId } });
      if (!proposal) throw new NotFoundError("This item was not found.");
      const fields = await tx.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
      const shown = new Set(fieldIds);
      if (fieldIds.some((fieldId) => !fields.some((field) => field.id === fieldId))) throw new NotFoundError("This change was not found.");
      const undecided = fields.filter((field) => field.decision === "PENDING");
      if (undecided.some((field) => !shown.has(field.id))) {
        throw new ValidationError("This item changed after the page loaded. Reload it and check every change.");
      }
      if (undecided.some((field) => isAgentWriteField(field.fieldKey))) {
        throw new ValidationError("Accept or reject each change proposed by an agent yourself before applying.");
      }
      if (undecided.some((field) => field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY)) await requirePermission(ctx, "contacts", "read");
      const now = new Date();
      if (undecided.length > 0) {
        await tx.proposalField.updateMany({
          where: { proposalId, decision: "PENDING", id: { in: undecided.map((field) => field.id) } },
          data: { decision: "ACCEPTED", decidedAt: now },
        });
      }
      const decided = fields.map((field) => (field.decision === "PENDING" ? { ...field, decision: "ACCEPTED" as const } : field));
      const refusal = refuseApply({ companyId: proposal.companyId, contactId: proposal.contactId, fields: decided });
      if (refusal === "REJECT_ALL") throw new ValidationError("Accept at least one change, or use Reject all.");
      if (refusal) throw refusal;
      const accepted = decided.filter((field) => field.decision === "ACCEPTED");
      const { appliedKeys, failures } = await runAppliers(ctx, proposal, accepted);
      const outcome = applyOutcome(accepted.length, appliedKeys.length);
      if (outcome === "NOTHING") throw new AppError(failures[0] ?? "Nothing was applied.", "APPLY_FAILED", 422);
      if (undecided.length > 0) {
        await writeAudit(tx, ctx, {
          action: "INTAKE_ACCEPTED_ALL",
          resource: "intake",
          resourceId: proposalId,
          summary: "Accepted " + undecided.length + " change(s) shown on the page from " + (proposal.title ?? "an intake item"),
          proposalId,
        });
      }
      await settleProposal(tx, ctx, proposal, { outcome, acceptedCount: accepted.length, appliedKeys, failures });
      return { outcome, applied: appliedKeys.length, failures };
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
