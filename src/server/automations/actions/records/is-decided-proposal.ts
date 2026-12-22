import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPersonDecision } from "@/server/intake/has-person-decision";

// True when a person has already decided the item or any of its fields. Such an item is left alone by automations.
export async function isDecidedProposal(ctx: Ctx, proposal: { id: string; status: string; changes: unknown }): Promise<boolean> {
  if (proposal.status !== "PENDING") return true;
  const fields = await getScopedDb(ctx).proposalField.findMany({ where: { proposalId: proposal.id }, select: { id: true, decision: true } });
  return hasPersonDecision(fields, proposal.changes);
}
