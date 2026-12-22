import type { ScopedTx } from "@/lib/db/scoped-types";
import type { AutomationTriggerName } from "../automation-kinds";

// How many enabled, not deleted automations listen for this trigger (and this form, when one is given). Zero means no event row is written.
export async function countListeningAutomations(tx: ScopedTx, workspaceId: string, trigger: AutomationTriggerName, formId?: string): Promise<number> {
  return tx.automation.count({
    where: { workspaceId, trigger, status: "ENABLED", deletedAt: null, ...(formId ? { formId } : {}) },
  });
}
