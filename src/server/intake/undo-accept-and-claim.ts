import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Compensates phase 1 when no applier changed anything: puts the item back to PENDING and the changes this call accepted back to
// undecided, so a person can look again. Changes decided earlier are left as they were. Writes an audit row to say so.
export async function undoAcceptAndClaim(ctx: Ctx, proposalId: string, acceptedNowIds: readonly string[]): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    const released = await tx.proposal.updateMany({
      where: { id: proposalId, status: "APPROVED" },
      data: { status: "PENDING", decidedById: null, decidedAt: null },
    });
    if (released.count === 0) return;
    if (acceptedNowIds.length > 0) {
      await tx.proposalField.updateMany({
        where: { proposalId, decision: "ACCEPTED", id: { in: [...acceptedNowIds] } },
        data: { decision: "PENDING", decidedAt: null },
      });
    }
    await writeAudit(tx, ctx, {
      action: "INTAKE_ACCEPT_UNDONE",
      resource: "intake",
      resourceId: proposalId,
      summary: "Nothing could be applied, so " + acceptedNowIds.length + " change(s) accepted by the apply are undecided again",
      proposalId,
    });
  });
}
