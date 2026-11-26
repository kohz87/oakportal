import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonDecision } from "./assert-person-decision";
import { proposalIdSchema } from "./schemas";

// Marks every field of a pending intake item as accepted. The changes are still applied by a separate step.
export async function acceptAllFields(ctx: Ctx, input: unknown): Promise<{ accepted: number }> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.findFirst({
      where: { id: proposalId },
      select: { id: true, status: true, title: true },
    });
    if (!proposal) throw new NotFoundError("This item was not found.");
    if (proposal.status !== "PENDING") throw new ConflictError("This item was already decided.");
    const fieldCount = await tx.proposalField.count({ where: { proposalId } });
    if (fieldCount === 0) throw new ValidationError("This item has no field changes to accept.");
    const result = await tx.proposalField.updateMany({
      where: { proposalId, decision: { not: "ACCEPTED" } },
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
