import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { decideProposalField } from "@/server/intake/decide-proposal-field";

// Test helper: accepts every still-undecided field one by one, the way a person pressing Accept on each would.
export async function acceptAllFields(ctx: Ctx, input: { proposalId: string }): Promise<{ accepted: number }> {
  const fields = await db.proposalField.findMany({ where: { proposalId: input.proposalId, decision: "PENDING" }, orderBy: { id: "asc" } });
  for (const field of fields) await decideProposalField(ctx, { fieldId: field.id, decision: "ACCEPTED" });
  return { accepted: fields.length };
}
