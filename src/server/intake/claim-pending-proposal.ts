import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";

// Moves a PENDING proposal to APPROVED (the in-progress claim) before its changes are written, so two clicks
// cannot apply it twice. applyProposal then settles it as APPLIED or PARTIAL; a failed run releases it to PENDING.
export async function claimPendingProposal(ctx: Ctx, proposalId: string): Promise<void> {
  const result = await getScopedDb(ctx).proposal.updateMany({
    where: { id: proposalId, status: "PENDING" },
    data: { status: "APPROVED", decidedById: ctx.userId, decidedAt: new Date() },
  });
  if (result.count === 0) throw new ConflictError("This item was already decided.");
}
