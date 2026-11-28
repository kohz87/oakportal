import type { Prisma } from "@/generated/prisma/client";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Agent writes never change pipelines directly: they create a PENDING Proposal for a person to approve.
export async function proposePipelineChange(ctx: Ctx, changes: Record<string, unknown>, summary: string) {
  const payload = changes as Prisma.InputJsonObject;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: ctx.channel === "score" ? "SCORE" : "AGENT",
        sourceName: ctx.actorName ?? "Agent",
        resource: "pipelines",
        changes: payload,
      },
    });
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource: "pipelines",
      resourceId: proposal.id,
      summary,
      proposalId: proposal.id,
      after: payload,
    });
    return { kind: "proposed", proposalId: proposal.id } satisfies ProposedResult;
  });
}
