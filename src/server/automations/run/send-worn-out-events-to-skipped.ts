import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { EVENT_MAX_ATTEMPTS } from "./automation-run-constants";
import { skipAutomationEvent } from "./skip-automation-event";

const WORN_OUT_TEXT = "Matching this event was stopped part way and no tries are left. It was skipped.";

// Events whose worker died on the last allowed try (the lease ran out with no tries left) are skipped, not left PROCESSING for ever.
// Runs first in each claim.
export async function sendWornOutEventsToSkipped(ctx: Ctx, now: Date): Promise<void> {
  const worn = await getScopedDb(ctx).automationEvent.findMany({
    where: { status: "PROCESSING", leaseExpiresAt: { lt: now }, attempts: { gte: EVENT_MAX_ATTEMPTS } },
    select: { id: true, claimToken: true, trigger: true, subjectId: true },
  });
  for (const event of worn) {
    try {
      await skipAutomationEvent(ctx, event, WORN_OUT_TEXT);
    } catch (err) {
      // One row that cannot be written must not stop the pass; it is swept again next time.
      logger.warn("Could not skip a worn-out automation event", { eventId: event.id, error: err instanceof Error ? err.name : "error" });
    }
  }
}
