import type { Prisma } from "@/generated/prisma/client";
import type { ProposedResult } from "@/lib/proposals/write-result";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";

// Agent calendar writes never change the calendar: they create a PENDING Proposal for a person with "approve" to apply.
export async function proposeCalendarWrite(ctx: Ctx, changes: Prisma.InputJsonObject, summary: string) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: ctx.channel === "score" ? "SCORE" : "AGENT",
        sourceName: ctx.actorName ?? "Agent",
        resource: "calendar",
        changes,
      },
    });
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource: "calendar",
      resourceId: proposal.id,
      summary,
      proposalId: proposal.id,
      after: changes,
    });
    return { kind: "proposed", proposalId: proposal.id } satisfies ProposedResult;
  });
}
