import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import { MERGE_CONTACTS_KEY } from "./appliers/agent-write-field-keys";
import { assertPersonDecision } from "./assert-person-decision";
import { proposalIdSchema } from "./schemas";

// Not used by the intake page (it accepts and applies with acceptAndApplyProposal, which never bulk-accepts agent changes). Marks every still-undecided field of a pending intake item as accepted. Fields already rejected stay rejected. The changes are still applied by a separate step.
export async function acceptAllFields(ctx: Ctx, input: unknown): Promise<{ accepted: number }> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    // A no-op write that takes the row lock, so this cannot run while the item is being applied.
    const locked = await tx.proposal.updateMany({ where: { id: proposalId, status: "PENDING" }, data: { status: "PENDING" } });
    if (locked.count === 0) throw new ConflictError("This item was already decided.");
    const proposal = await tx.proposal.findFirst({ where: { id: proposalId }, select: { id: true, title: true } });
    if (!proposal) throw new NotFoundError("This item was not found.");
    const fieldCount = await tx.proposalField.count({ where: { proposalId } });
    if (fieldCount === 0) throw new ValidationError("This item has no field changes to accept.");
    const undecidedRecipients = await tx.proposalField.count({ where: { proposalId, decision: "PENDING", fieldKey: DOCUMENT_REQUEST_RECIPIENTS_KEY } });
    if (undecidedRecipients > 0) await requirePermission(ctx, "contacts", "read");
    const undecidedMerges = await tx.proposalField.count({ where: { proposalId, decision: "PENDING", fieldKey: MERGE_CONTACTS_KEY } });
    if (undecidedMerges > 0) await requirePermission(ctx, "contacts", "delete");
    const result = await tx.proposalField.updateMany({
      where: { proposalId, decision: "PENDING" },
      data: { decision: "ACCEPTED", decidedAt: new Date() },
    });
    await writeAudit(tx, ctx, {
      action: "INTAKE_ACCEPTED_ALL",
      resource: "intake",
      resourceId: proposalId,
      summary: "Accepted " + result.count + " change(s) from " + (proposal.title ?? "an intake item"),
      proposalId,
    });
    return { accepted: result.count };
  });
}
