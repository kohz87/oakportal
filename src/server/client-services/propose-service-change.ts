import type { Prisma } from "@/generated/prisma/client";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Agent writes never change client data (docs/CONTRACTS.md §4): they create a PENDING Proposal for a person to approve.
export async function proposeServiceChange(
  ctx: Ctx,
  resource: "services" | "deadlines",
  changes: Prisma.InputJsonObject,
  summary: string,
) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: ctx.channel === "score" ? "SCORE" : "AGENT",
        sourceName: ctx.actorName ?? "Agent",
        resource,
        changes,
      },
    });
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource,
      resourceId: proposal.id,
      summary,
      proposalId: proposal.id,
      after: changes,
    });
    return { kind: "proposed", proposalId: proposal.id } satisfies ProposedResult;
  });
}
