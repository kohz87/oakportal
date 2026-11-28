import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { createAgentProposal } from "@/server/mcp/propose";

// Agents never change a reading: their change becomes a PENDING proposal on the vault resource for a person to decide.
export async function createAgentFinancialProposal(
  ctx: Ctx,
  input: { title: string; summary: string; companyId: string | null; changes: Prisma.InputJsonObject },
): Promise<ProposedResult> {
  const { proposalId } = await createAgentProposal(ctx, {
    resource: "vault",
    title: input.title,
    summary: input.summary,
    companyId: input.companyId,
    changes: input.changes,
  });
  return { kind: "proposed", proposalId };
}
