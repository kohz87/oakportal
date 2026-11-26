import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Puts a claimed proposal back to PENDING when nothing could be applied, so a person can try again.
export async function releaseProposalClaim(ctx: Ctx, proposalId: string): Promise<void> {
  await getScopedDb(ctx).proposal.updateMany({
    where: { id: proposalId, status: "APPROVED" },
    data: { status: "PENDING", decidedById: null, decidedAt: null },
  });
}
