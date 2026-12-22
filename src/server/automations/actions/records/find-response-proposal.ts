import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { idForEffect } from "../../run/id-for-effect";

// The intake item of one response: the one this step made (its deterministic id) first, else the item the form made at submit. Null when
// the response had no mapped answers and this step has not made one yet.
export async function findResponseProposal(ctx: Ctx, input: { submissionId: string; effectKey: string }) {
  const scoped = getScopedDb(ctx);
  const own = await scoped.proposal.findFirst({ where: { id: idForEffect(input.effectKey, "proposal") } });
  if (own) return own;
  return scoped.proposal.findFirst({ where: { sourceRef: input.submissionId, source: "FORM" } });
}
