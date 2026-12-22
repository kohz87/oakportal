import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The intake item the nearest earlier step of this run made and finished, or null. Such a step is an update of the response's record or a
// company change suggestion, whether or not a person had decided the item or it already had another company.
export async function nearestEarlierProposal(ctx: Ctx, runId: string, position: number): Promise<string | null> {
  const step = await getScopedDb(ctx).automationStepRun.findFirst({
    where: { runId, position: { lt: position }, outputKind: { in: ["proposal", "proposalHandled", "proposalOtherCompany"] }, status: "SUCCEEDED" },
    orderBy: { position: "desc" },
    select: { outputRef: true },
  });
  return step?.outputRef ?? null;
}
