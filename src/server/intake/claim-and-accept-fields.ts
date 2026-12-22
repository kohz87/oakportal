import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import type { FieldForApply, ProposalForApply } from "./appliers/intake-applier";
import { assertNotBeingFilledIn } from "./assert-not-being-filled-in";
import { isAgentWriteField } from "./is-agent-write-field";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { refuseApply } from "./refuse-apply";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";

export interface ClaimedProposal {
  proposal: ProposalForApply & { sourceName: string };
  accepted: FieldForApply[];
  // The keys an automation already wrote. They are never written again, and count as applied.
  automaticKeys: string[];
  // The fields this call moved from PENDING to ACCEPTED (undone if nothing could be applied).
  acceptedNowIds: string[];
}

// Phase 1 of "Apply accepted changes": one short transaction that claims the item (PENDING to APPROVED), accepts the changes the
// page showed that are still undecided, and runs every check. Any refusal rolls all of it back. Agent write changes (see
// isAgentWriteField) are never accepted here; each needs its own Accept. Nothing is applied yet and the appliers run after it commits.
export async function claimAndAcceptFields(ctx: Ctx, proposalId: string, fieldIds: readonly string[]): Promise<ClaimedProposal> {
  await settleStaleAutoClaim(ctx, proposalId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const claimed = await tx.proposal.updateMany({
      where: { id: proposalId, status: "PENDING" },
      data: { status: "APPROVED", decidedById: ctx.userId, decidedAt: new Date() },
    });
    if (claimed.count === 0) throw new ConflictError("This item was already decided.");
    const proposal = await tx.proposal.findFirst({ where: { id: proposalId } });
    if (!proposal) throw new NotFoundError("This item was not found.");
    await assertNotBeingFilledIn(tx, proposal.changes);
    const fields = await tx.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
    const written = new Set(readAutoApplyMarks(proposal.changes).written);
    const shown = new Set(fieldIds);
    if (fieldIds.some((fieldId) => !fields.some((field) => field.id === fieldId))) throw new NotFoundError("This change was not found.");
    const undecided = fields.filter((field) => field.decision === "PENDING");
    if (undecided.some((field) => !shown.has(field.id))) {
      throw new ValidationError("This item changed after the page loaded. Reload it and check every change.");
    }
    if (undecided.some((field) => isAgentWriteField(field.fieldKey, proposal.source === "BIZFILE"))) {
      throw new ValidationError("Accept or reject each change proposed by an agent yourself before applying.");
    }
    if (undecided.some((field) => field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY)) await requirePermission(ctx, "contacts", "read");
    if (undecided.length > 0) {
      await tx.proposalField.updateMany({
        where: { proposalId, decision: "PENDING", id: { in: undecided.map((field) => field.id) } },
        data: { decision: "ACCEPTED", decidedAt: new Date() },
      });
    }
    const decided = fields.map((field) => (field.decision === "PENDING" ? { ...field, decision: "ACCEPTED" as const } : field));
    const refusal = refuseApply({ companyId: proposal.companyId, contactId: proposal.contactId, fields: decided });
    if (refusal === "REJECT_ALL") throw new ValidationError("Accept at least one change, or discard the item.");
    if (refusal) throw refusal;
    if (undecided.length > 0) {
      await writeAudit(tx, ctx, {
        action: "INTAKE_ACCEPTED_ALL",
        resource: "intake",
        resourceId: proposalId,
        summary: "Accepted " + undecided.length + " change(s) shown on the page from " + (proposal.title ?? "an intake item"),
        proposalId,
      });
    }
    return {
      proposal,
      accepted: decided.filter((field) => field.decision === "ACCEPTED" && !written.has(field.id)),
      automaticKeys: decided.filter((field) => written.has(field.id)).map((field) => field.fieldKey),
      acceptedNowIds: undecided.map((field) => field.id),
    };
  });
}
