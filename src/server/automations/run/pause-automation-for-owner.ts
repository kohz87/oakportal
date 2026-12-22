import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Pauses an enabled automation with a plain reason, and records it. Only an enabled one is changed, so a paused or archived one keeps its state.
export async function pauseAutomationForOwner(ctx: Ctx, origin: { automationId: string; runId: string; ownerUserId: string | null }, reason: string): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    const paused = await tx.automation.updateMany({ where: { id: origin.automationId, status: "ENABLED" }, data: { status: "PAUSED", pausedReason: reason } });
    if (paused.count !== 1) return;
    await writeAudit(tx, ctx, { action: "AUTOMATION_PAUSED", resource: "automations", resourceId: origin.automationId, summary: "Automation paused: " + reason, after: origin });
  });
}
