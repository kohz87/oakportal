import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { shownCode } from "@/lib/labels/shown-code";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertNotBeingFilledIn } from "./assert-not-being-filled-in";
import { assertPersonDecision } from "./assert-person-decision";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { proposalIdSchema } from "./schemas";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";

// Rejects a pending intake item and all its fields (Reject all, or Reject on an agent proposal). Nothing changes.
export async function rejectProposal(ctx: Ctx, input: unknown): Promise<{ rejected: true }> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  await settleStaleAutoClaim(ctx, proposalId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const now = new Date();
    // The write that takes the row lock comes first, so the marks read below include a claim made a moment ago.
    const claimed = await tx.proposal.updateMany({
      where: { id: proposalId, status: "PENDING" },
      data: { status: "REJECTED", decidedById: ctx.userId, decidedAt: now, note: "Rejected, nothing changed" },
    });
    const current = await tx.proposal.findFirst({ where: { id: proposalId }, select: { title: true, resource: true, changes: true } });
    if (!current) throw new NotFoundError("This item was not found.");
    if (claimed.count === 0) throw new ConflictError("This item was already decided.");
    await assertNotBeingFilledIn(tx, current.changes);
    // What an automation already wrote stays on the record, so those fields keep saying so.
    const { written } = readAutoApplyMarks(current.changes);
    await tx.proposalField.updateMany({
      where: { proposalId, id: { notIn: written } },
      data: { decision: "REJECTED", decidedAt: now },
    });
    if (written.length > 0) {
      await tx.proposal.update({ where: { id: proposalId }, data: { note: "Rejected. What an automation had filled in stays on the record." } });
    }
    await writeAudit(tx, ctx, {
      action: "INTAKE_REJECTED",
      resource: "intake",
      resourceId: proposalId,
      summary: "Rejected " + (current.title ?? shownCode(current.resource) + " change") + (written.length > 0 ? "; what an automation filled in stays" : "; nothing changed"),
      proposalId,
    });
    return { rejected: true };
  });
}
