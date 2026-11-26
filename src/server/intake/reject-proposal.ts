import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonDecision } from "./assert-person-decision";
import { proposalIdSchema } from "./schemas";

// Rejects a pending intake item and all its fields (Reject all, or Reject on an agent proposal). Nothing changes.
export async function rejectProposal(ctx: Ctx, input: unknown): Promise<{ rejected: true }> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const current = await tx.proposal.findFirst({
      where: { id: proposalId },
      select: { id: true, status: true, title: true, resource: true },
    });
    if (!current) throw new NotFoundError("This item was not found.");
    const now = new Date();
    const claimed = await tx.proposal.updateMany({
      where: { id: proposalId, status: "PENDING" },
      data: { status: "REJECTED", decidedById: ctx.userId, decidedAt: now, note: "Rejected, nothing changed" },
    });
    if (claimed.count === 0) throw new ConflictError("This item was already decided.");
    await tx.proposalField.updateMany({
      where: { proposalId },
      data: { decision: "REJECTED", decidedAt: now },
    });
    await writeAudit(tx, ctx, {
      action: "INTAKE_REJECTED",
      resource: "intake",
      resourceId: proposalId,
      summary: "Rejected " + (current.title ?? current.resource + " change") + "; nothing changed",
      proposalId,
    });
    return { rejected: true };
  });
}
