import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";

// Settles the intake fields a step had claimed, once the step is closed, so lists and counts do not show them as waiting until someone
// opens the item. It never fails the caller: a claim left over is settled when the item is next opened or acted on.
export async function settleClaimsOfStep(ctx: Ctx, stepRunId: string): Promise<void> {
  try {
    const rows = await getScopedDb(ctx).proposal.findMany({
      where: { status: "PENDING", changes: { path: ["autoClaim", "stepRunId"], equals: stepRunId } },
      select: { id: true },
    });
    for (const row of rows) await settleStaleAutoClaim(ctx, row.id);
  } catch (err) {
    logger.warn("Could not settle what a stopped step had claimed", { stepRunId, error: err instanceof Error ? err.name : "error" });
  }
}
