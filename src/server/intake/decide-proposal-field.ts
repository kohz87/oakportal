import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import { MERGE_CONTACTS_KEY } from "./appliers/agent-write-field-keys";
import { assertPersonDecision } from "./assert-person-decision";
import { decideFieldSchema } from "./schemas";

// Accepts or rejects one field of an intake item. Nothing is written to the record until the item is applied.
export async function decideProposalField(ctx: Ctx, input: unknown) {
  const { fieldId, decision } = parseOrThrow(decideFieldSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const field = await tx.proposalField.findFirst({ where: { id: fieldId } });
    if (!field) throw new NotFoundError("This change was not found.");
    // Accepting recipients means approving mail to the people shown, so the approver must be able to see them.
    if (decision === "ACCEPTED" && field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY) await requirePermission(ctx, "contacts", "read");
    // Accepting a merge means archiving contacts, so the approver must be able to delete contacts.
    if (decision === "ACCEPTED" && field.fieldKey === MERGE_CONTACTS_KEY) await requirePermission(ctx, "contacts", "delete");
    // A no-op write that takes the row lock, so a decision cannot slip in while the item is being applied.
    const locked = await tx.proposal.updateMany({ where: { id: field.proposalId, status: "PENDING" }, data: { status: "PENDING" } });
    if (locked.count === 0) throw new ConflictError("This item was already decided.");
    const proposal = await tx.proposal.findFirst({ where: { id: field.proposalId }, select: { id: true, title: true } });
    if (!proposal) throw new NotFoundError("This item was not found.");
    const row = await tx.proposalField.update({
      where: { id: fieldId },
      data: { decision, decidedAt: new Date() },
    });
    const verb = decision === "ACCEPTED" ? "Accepted" : "Rejected";
    await writeAudit(tx, ctx, {
      action: "INTAKE_FIELD_DECIDED",
      resource: "intake",
      resourceId: proposal.id,
      summary: verb + " " + field.label + " from " + (proposal.title ?? "an intake item"),
      proposalId: proposal.id,
      after: { fieldKey: field.fieldKey, decision },
    });
    return { fieldId: row.id, decision: row.decision };
  });
}
