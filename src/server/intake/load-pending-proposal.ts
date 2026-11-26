import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";

// The proposal with its fields, when it is still waiting for a decision.
export async function loadPendingProposal(ctx: Ctx, proposalId: string) {
  const scoped = getScopedDb(ctx);
  const proposal = await scoped.proposal.findFirst({ where: { id: proposalId } });
  if (!proposal) throw new NotFoundError("This item was not found.");
  if (proposal.status !== "PENDING") throw new ConflictError("This item was already decided.");
  const fields = await scoped.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
  return { ...proposal, fields };
}
