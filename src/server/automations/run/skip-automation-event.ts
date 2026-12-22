import type { AutomationEvent } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Gives up on a claimed event: it is marked SKIPPED with a plain reason, and recorded in the audit log so staff can learn that nothing ran
// for it. Only the holder of the claim may do it.
export async function skipAutomationEvent(ctx: Ctx, event: Pick<AutomationEvent, "id" | "claimToken" | "trigger" | "subjectId">, reason: string, matchedAt?: Date): Promise<"done" | "lost"> {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const done = await tx.automationEvent.updateMany({
      where: { id: event.id, claimToken: event.claimToken, status: "PROCESSING" },
      data: { status: "SKIPPED", matchedAt, lastError: reason, claimToken: null, leaseExpiresAt: null },
    });
    if (done.count !== 1) return "lost" as const;
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_EVENT_SKIPPED",
      resource: "automations",
      resourceId: event.id,
      summary: "An automation event was skipped: " + reason,
      after: { eventId: event.id, trigger: event.trigger, subjectId: event.subjectId },
    });
    return "done" as const;
  });
}
