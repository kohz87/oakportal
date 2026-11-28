import type { Prisma } from "@/generated/prisma/client";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Agent writes to rules never change a live rule. They create a PENDING Proposal that a person with approve permission applies.
export async function proposeRuleChange(ctx: Ctx, action: string, changes: Prisma.InputJsonObject, summary: string) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: ctx.channel === "score" ? "SCORE" : "AGENT",
        sourceName: ctx.actorName ?? "Agent",
        resource: "rules",
        changes: { action, ...changes },
      },
    });
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource: "rules",
      resourceId: proposal.id,
      summary,
      proposalId: proposal.id,
      after: { action, ...changes },
    });
    return { kind: "proposed", proposalId: proposal.id } satisfies ProposedResult;
  });
}
