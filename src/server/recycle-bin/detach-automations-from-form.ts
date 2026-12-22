import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";

const REASON = "Its form was removed from the recycle bin";

// Before a form is removed for good: the automations that name it are paused (with an audit entry) and no longer point at it, so their
// foreign key does not keep the form in the bin for ever. An automation with no form matches no response. Run in the purge's transaction.
export async function detachAutomationsFromForm(tx: ScopedTx, ctx: Ctx, formId: string): Promise<void> {
  const enabled = await tx.automation.findMany({ where: { formId, status: "ENABLED" }, select: { id: true } });
  for (const { id } of enabled) {
    await tx.automation.updateMany({ where: { id }, data: { status: "PAUSED", pausedReason: REASON } });
    await writeAudit(tx, ctx, { action: "AUTOMATION_PAUSED", resource: "automations", resourceId: id, summary: "Automation paused: " + REASON });
  }
  await tx.automation.updateMany({ where: { formId }, data: { formId: null } });
}
