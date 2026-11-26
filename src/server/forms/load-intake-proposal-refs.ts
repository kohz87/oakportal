import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The submission ids that already have an intake proposal.
export async function loadIntakeProposalRefs(ctx: Ctx, submissionIds: readonly string[]): Promise<Set<string>> {
  if (submissionIds.length === 0) return new Set();
  const rows = await getScopedDb(ctx).proposal.findMany({
    where: { sourceKind: "FORM", sourceRef: { in: [...submissionIds] } },
    select: { sourceRef: true },
  });
  return new Set(rows.map((row) => row.sourceRef).filter((ref): ref is string => ref !== null));
}
