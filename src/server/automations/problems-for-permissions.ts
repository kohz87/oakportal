import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { recordStepPermissions } from "./actions/records/record-step-permissions";
import { ACTION_LABEL, PERMISSION_PLAIN } from "./automation-labels";
import type { AutomationActionName } from "./automation-kinds";

// Problems when the person turning it on lacks a permission one of the steps needs, given its settings (the owner is checked again at each
// run). The two record steps are left to problemsForRecordSteps.
export async function problemsForPermissions(ctx: Ctx, steps: readonly { actionType: AutomationActionName; config?: unknown }[]): Promise<string[]> {
  const problems: string[] = [];
  const checked = new Set<string>();
  for (const { actionType, config } of steps) {
    if (actionType === "UPDATE_RECORDS_FROM_RESPONSE" || actionType === "PROPOSE_COMPANY_UPDATE") continue;
    for (const permission of recordStepPermissions(actionType, (config ?? {}) as Record<string, unknown>)) {
      const key = permission.resource + ":" + permission.action;
      if (checked.has(key)) continue;
      checked.add(key);
      if (await hasPermission(ctx, permission.resource, permission.action)) continue;
      problems.push("You need permission to " + (PERMISSION_PLAIN[key] ?? permission.resource) + " to turn on " + ACTION_LABEL[actionType] + ".");
    }
  }
  return problems;
}
