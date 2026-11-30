import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The id of a pending agent proposal for the same thing, or null. Proposal tools store a dedupeKey in changes and refuse a second one,
// so Score cannot fill the inbox by asking twice.
export async function findPendingAgentProposal(ctx: Ctx, resource: string, dedupeKey: string): Promise<string | null> {
  const found = await getScopedDb(ctx).proposal.findFirst({
    where: { status: "PENDING", sourceKind: "AGENT", resource, changes: { path: ["dedupeKey"], equals: dedupeKey } },
    select: { id: true },
  });
  return found?.id ?? null;
}
