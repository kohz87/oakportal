import type { AutomationEvent } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { EVENT_MAX_ATTEMPTS } from "./automation-run-constants";
import { laterOfNow } from "./later-of-now";
import { skipAutomationEvent } from "./skip-automation-event";
import { stepBackoffMs } from "./step-backoff-ms";

const RETRY_TEXT = "Could not match this event. It will be tried again.";
const GAVE_UP_TEXT = "Could not match this event after several tries. It was skipped.";

// Puts a claimed event back to wait (with a backoff) after a failed match, or skips it once its tries are used up. Only the holder of the claim may change it.
export async function recordEventFailure(ctx: Ctx, event: AutomationEvent, now: Date): Promise<void> {
  if (event.attempts >= EVENT_MAX_ATTEMPTS) {
    await skipAutomationEvent(ctx, event, GAVE_UP_TEXT);
    return;
  }
  await getScopedDb(ctx).automationEvent.updateMany({
    where: { id: event.id, claimToken: event.claimToken, status: "PROCESSING" },
    data: { status: "PENDING", availableAt: new Date(laterOfNow(now).getTime() + stepBackoffMs(event.attempts)), lastError: RETRY_TEXT, claimToken: null, leaseExpiresAt: null },
  });
}
