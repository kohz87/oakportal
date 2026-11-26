import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Number of field rows per proposal, for the list. One query for all the given proposals.
export async function loadFieldCounts(ctx: Ctx, proposalIds: readonly string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (proposalIds.length === 0) return counts;
  const rows = await getScopedDb(ctx).proposalField.findMany({
    where: { proposalId: { in: [...proposalIds] } },
    select: { proposalId: true },
  });
  for (const row of rows) counts.set(row.proposalId, (counts.get(row.proposalId) ?? 0) + 1);
  return counts;
}
