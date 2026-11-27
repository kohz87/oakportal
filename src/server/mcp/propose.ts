import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface AgentProposalField {
  fieldKey: string;
  label: string;
  incomingValue: Prisma.InputJsonValue;
  // What is on file now, shown beside the incoming value.
  currentValue?: Prisma.InputJsonValue;
}

export interface AgentProposalInput {
  resource: string;
  title: string;
  summary: string;
  companyId?: string | null;
  changes: Prisma.InputJsonObject;
  fields?: AgentProposalField[];
}

// For writes whose service refuses agents: a PENDING Proposal (sourceKind AGENT) with one ProposalField per change,
// and a PROPOSAL_CREATED audit row, in one transaction. Nothing changes on the record until a person approves it.
export async function createAgentProposal(ctx: Ctx, input: AgentProposalInput): Promise<{ proposalId: string }> {
  const fields = input.fields ?? [];
  return getScopedDb(ctx).$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: {
        workspaceId: ctx.workspaceId,
        source: ctx.channel === "score" ? "SCORE" : "AGENT",
        sourceKind: "AGENT",
        sourceName: ctx.actorName ?? "Agent",
        resource: input.resource,
        title: input.title,
        companyId: input.companyId ?? null,
        changes: input.changes,
      },
      select: { id: true },
    });
    if (fields.length > 0) {
      await tx.proposalField.createMany({
        data: fields.map((field) => ({
          workspaceId: ctx.workspaceId,
          proposalId: proposal.id,
          fieldKey: field.fieldKey,
          label: field.label,
          incomingValue: field.incomingValue,
          ...(field.currentValue !== undefined ? { currentValue: field.currentValue } : {}),
        })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "PROPOSAL_CREATED",
      resource: input.resource,
      resourceId: proposal.id,
      summary: input.summary,
      proposalId: proposal.id,
      after: input.changes,
    });
    return { proposalId: proposal.id };
  });
}
