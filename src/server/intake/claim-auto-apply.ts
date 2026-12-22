import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { hasPersonDecision } from "./has-person-decision";
import { isAutoClaimLive } from "./is-auto-claim-live";
import { ownedSides } from "./owned-sides";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { withAutoApplyMarks } from "./with-auto-apply-marks";

// Claims the fields an automation is about to write, before it writes any: one transaction that holds the step, locks the item (as a
// person's decision does), stops if a person has decided any field, a link moved since the caller read the item, or another step holds a
// live claim, and moves the still-undecided ones on the step's own sides (see ownedSides) to ACCEPTED and marks them.
// Returns the ids this step holds, or null when the item is not the automation's to fill any more.
export interface ClaimAutoApplyInput {
  claim: StepClaim;
  proposalId: string;
  fieldIds: readonly string[];
  // The links the caller read its values through.
  links: { companyId: string | null; contactId: string | null };
  effectKey: string;
  companyFollowsContact: boolean;
}

export async function claimAutoApply(ctx: Ctx, input: ClaimAutoApplyInput): Promise<Set<string> | null> {
  return getScopedDb(ctx).$transaction(async (tx) => {
    await holdStepClaim(tx, input.claim);
    const locked = await tx.proposal.updateMany({ where: { id: input.proposalId, status: "PENDING" }, data: { status: "PENDING" } });
    if (locked.count === 0) return null;
    const proposal = await tx.proposal.findFirst({ where: { id: input.proposalId }, select: { changes: true, companyId: true, contactId: true } });
    const fields = await tx.proposalField.findMany({ where: { proposalId: input.proposalId }, select: { id: true, fieldKey: true, decision: true } });
    if (!proposal || hasPersonDecision(fields, proposal.changes)) return null;
    // A person may have changed a link since the caller read the item; the lock makes what is read here final.
    if (proposal.companyId !== input.links.companyId || proposal.contactId !== input.links.contactId) return null;
    const marks = readAutoApplyMarks(proposal.changes);
    // Another step's claim is never taken over. Live, it is left alone. Stopped since the caller settled the item, the next try settles it.
    if (marks.claim && marks.claim.stepRunId !== input.claim.stepRunId) {
      if (await isAutoClaimLive(tx, marks.claim)) return null;
      throw new ConflictError("This item changed while it was being filled in. Try again.");
    }
    const own = ownedSides(proposal.changes, input.effectKey, input.companyFollowsContact);
    const asked = new Set(input.fieldIds);
    const wanted = new Set(fields.filter((field) => asked.has(field.id) && (field.fieldKey.startsWith("contact.") ? own.contact : own.company)).map((field) => field.id));
    // What is left of a claim here is this step's own, from an earlier try.
    const held = new Set(marks.claim?.fieldIds.filter((id) => wanted.has(id)) ?? []);
    const fresh = fields.filter((field) => wanted.has(field.id) && field.decision === "PENDING").map((field) => field.id);
    if (fresh.length > 0) {
      await tx.proposalField.updateMany({ where: { id: { in: fresh }, decision: "PENDING" }, data: { decision: "ACCEPTED", decidedAt: new Date() } });
    }
    for (const id of fresh) held.add(id);
    const claimed = [...new Set([...(marks.claim?.fieldIds ?? []), ...fresh])];
    await tx.proposal.update({
      where: { id: input.proposalId },
      data: { changes: withAutoApplyMarks(proposal.changes, { written: marks.written, claim: { stepRunId: input.claim.stepRunId, fieldIds: claimed } }) },
    });
    return held;
  });
}
