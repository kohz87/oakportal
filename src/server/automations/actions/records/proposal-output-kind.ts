import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readAutoApplyMarks } from "@/server/intake/read-auto-apply-marks";

// What a records step says about an item it found already decided: "proposalHandled" when a person decided it, or "proposal" when
// every field on it was filled in by an automation (this step's own earlier try included).
export async function proposalOutputKind(ctx: Ctx, proposalId: string): Promise<"proposal" | "proposalHandled"> {
  const scoped = getScopedDb(ctx);
  const proposal = await scoped.proposal.findFirst({ where: { id: proposalId }, select: { changes: true } });
  const marks = readAutoApplyMarks(proposal?.changes);
  const own = new Set([...marks.written, ...(marks.claim?.fieldIds ?? [])]);
  const fields = await scoped.proposalField.findMany({ where: { proposalId }, select: { id: true } });
  return fields.length > 0 && fields.every((field) => own.has(field.id)) ? "proposal" : "proposalHandled";
}
