import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import { loadLiveFieldValues } from "./appliers/load-live-field-values";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { settleProposal } from "./settle-proposal";
import { withAutoApplyMarks } from "./with-auto-apply-marks";

export interface SettleAutoApplyInput {
  claim: StepClaim;
  proposalId: string;
  links: { companyId: string | null; contactId: string | null };
  // Fields now on the record, and claimed fields that were not written and go back to a person.
  written: readonly { id: string; fieldKey: string; label?: string | null }[];
  released: readonly string[];
}

// Ends an automatic write. The written fields are marked as filled in, with what the record now holds as their current value; the
// others become undecided again. The item is settled as APPLIED only when every one of its fields was written by an automation.
// "lost": the item's claim is no longer this step's, or a link changed since the step read it, so nothing on the item was written.
export async function settleAutoApply(ctx: Ctx, input: SettleAutoApplyInput): Promise<"settled" | "lost"> {
  // A claim that kept no field leaves no mark behind, so there is nothing to check or settle.
  if (input.written.length === 0 && input.released.length === 0) return "settled";
  const keys = input.written.map((field) => field.fieldKey);
  const after = await loadLiveFieldValues(ctx, input.links, keys);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await holdStepClaim(tx, input.claim);
    const locked = await tx.proposal.updateMany({ where: { id: input.proposalId, status: "PENDING" }, data: { status: "PENDING" } });
    const proposal = await tx.proposal.findFirst({ where: { id: input.proposalId } });
    if (locked.count === 0 || !proposal) throw new ConflictError("This item was decided while it was being filled in.");
    const marks = readAutoApplyMarks(proposal.changes);
    const moved = proposal.companyId !== input.links.companyId || proposal.contactId !== input.links.contactId;
    if (marks.claim?.stepRunId !== input.claim.stepRunId || moved) return "lost";
    // Only what is still claimed is marked or handed back.
    const claimed = new Set(marks.claim.fieldIds);
    const filled = input.written.filter((field) => claimed.has(field.id));
    const released = input.released.filter((id) => claimed.has(id));
    const done = new Set([...filled.map((field) => field.id), ...released]);
    const written = [...new Set([...marks.written, ...filled.map((field) => field.id)])];
    const left = marks.claim.fieldIds.filter((id) => !done.has(id));
    const changes = withAutoApplyMarks(proposal.changes, { written, claim: { stepRunId: marks.claim.stepRunId, fieldIds: left } });
    for (const field of filled) {
      await tx.proposalField.updateMany({ where: { id: field.id }, data: { currentValue: toJsonOrDbNull(after[field.fieldKey] ?? null) } });
    }
    if (released.length > 0) {
      await tx.proposalField.updateMany({ where: { id: { in: released }, decision: "ACCEPTED" }, data: { decision: "PENDING", decidedAt: null } });
    }
    await tx.proposal.update({ where: { id: proposal.id }, data: { changes } });
    if (filled.length === 0) return "settled";
    const fields = await tx.proposalField.findMany({ where: { proposalId: proposal.id }, select: { id: true, fieldKey: true } });
    if (fields.every((field) => written.includes(field.id))) {
      const appliedKeys = fields.map((field) => field.fieldKey);
      const settled = { id: proposal.id, sourceName: proposal.sourceName, changes: changes as typeof proposal.changes };
      await settleProposal(tx, ctx, settled, { outcome: "APPLIED", acceptedCount: appliedKeys.length, appliedKeys, failures: [] });
      return "settled";
    }
    await writeAudit(tx, ctx, {
      action: "INTAKE_FIELD_DECIDED",
      resource: "intake",
      resourceId: proposal.id,
      summary: "Filled in " + filled.map((field) => field.label ?? field.fieldKey).join(", ") + " from " + (proposal.title ?? "an intake item") + " (blank fields only)",
      proposalId: proposal.id,
      after: { fieldKeys: filled.map((field) => field.fieldKey), decision: "ACCEPTED", automatic: true },
    });
    return "settled";
  });
}
