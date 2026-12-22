import type { Prisma } from "@/generated/prisma/client";

export const RESTORED_AUTOMATION_REASON = "Restored from a backup";
// The lastErrorCode of a step a restore closed.
export const RESTORED_STEP_CODE = "RESTORED";

// Called inside the restore transaction. A restore must never re-fire an automation: every enabled one is paused, events not yet
// matched are skipped, and steps still open are sent to Needs attention, with their runs. Staff enable an automation again (which sets a new enabledAt).
export async function pauseAutomationsAfterRestore(tx: Prisma.TransactionClient, workspaceId: string): Promise<void> {
  await tx.automation.updateMany({
    where: { workspaceId, status: "ENABLED" },
    data: { status: "PAUSED", pausedReason: RESTORED_AUTOMATION_REASON },
  });
  await tx.automationEvent.updateMany({
    where: { workspaceId, status: { in: ["PENDING", "PROCESSING"] } },
    data: { status: "SKIPPED", lastError: RESTORED_AUTOMATION_REASON, claimToken: null, leaseExpiresAt: null },
  });
  await tx.automationStepRun.updateMany({
    where: { workspaceId, status: { in: ["PENDING", "PROCESSING", "FAILED_RETRYABLE"] } },
    data: { status: "NEEDS_ATTENTION", finishedAt: new Date(), lastErrorCode: RESTORED_STEP_CODE, lastError: RESTORED_AUTOMATION_REASON, claimToken: null, leaseExpiresAt: null },
  });
  // Every run still running now has a step at Needs attention, so it shows the same.
  await tx.automationRun.updateMany({
    where: { workspaceId, status: "RUNNING" },
    data: { status: "NEEDS_ATTENTION", finishedAt: new Date() },
  });
}
