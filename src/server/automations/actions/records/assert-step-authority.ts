import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { AutomationActionName } from "../../automation-kinds";
import { recordStepPermissions } from "./record-step-permissions";

// The first check of every record step: the ctx must be the one an automation step made, and it must hold every permission the step needs
// (its grants came from the same list, and the owner was checked before the step started).
export async function assertStepAuthority(ctx: Ctx, actionType: AutomationActionName, config: Record<string, unknown>): Promise<void> {
  assertAutomationCtx(ctx);
  for (const permission of recordStepPermissions(actionType, config)) {
    await requirePermission(ctx, permission.resource, permission.action);
  }
}
