import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";
import { markStepNeedsAttention } from "./mark-step-needs-attention";

const WORN_OUT_TEXT = "A try was stopped part way and no tries are left. Check the run, then retry it.";

// Steps whose worker died on the last allowed try (the lease ran out with no tries left) go to a person, instead of being taken again.
// Runs first in each claim, as the filing queue does.
export async function sendWornOutStepsToAttention(ctx: Ctx, now: Date): Promise<number> {
  const worn = await getScopedDb(ctx).automationStepRun.findMany({
    where: { status: "PROCESSING", leaseExpiresAt: { lt: now }, attempts: { gte: STEP_MAX_ATTEMPTS } },
    select: { id: true, runId: true, claimToken: true },
  });
  let sent = 0;
  for (const step of worn) {
    try {
      if ((await markStepNeedsAttention(ctx, step, WORN_OUT_TEXT, "LEASE_LOST", now)) === "done") sent += 1;
    } catch (err) {
      // One row that cannot be written must not stop the pass; it is swept again next time.
      logger.warn("Could not close a worn-out automation step", { stepRunId: step.id, error: err instanceof Error ? err.name : "error" });
    }
  }
  return sent;
}
