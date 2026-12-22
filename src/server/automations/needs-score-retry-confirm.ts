import type { AutomationActionType } from "@/generated/prisma/client";
import { RESTORED_STEP_CODE } from "@/lib/backup/restore/pause-automations-after-restore";

// Score remembers a webhook id for this long (Score API-CONTRACT §17). After that, the same id starts a new job.
const SCORE_ID_MEMORY_MS = 24 * 60 * 60 * 1000;

// Whether a Retry could start a second Score job. A Hand to Score step a restore closed always could: the call may be from the history the
// backup threw away, so no time kept here bounds it. Otherwise: one that could first have been tried more than 24 hours ago, whatever its
// last error (an earlier try may have reached Score even when a later one failed another way). The first try is not stored (startedAt is
// rewritten by every try), so the caller gives the earliest time it could have been. Asking when nothing was sent costs one click.
// It does not guard the runner's own tries: after a pause of more than 24 hours they call Score with no question (open owner question).
export function needsScoreRetryConfirm(actionType: AutomationActionType, lastErrorCode: string | null, notBefore: Date, now: Date): boolean {
  if (actionType !== "HAND_TO_SCORE") return false;
  return lastErrorCode === RESTORED_STEP_CODE || now.getTime() - notBefore.getTime() > SCORE_ID_MEMORY_MS;
}
