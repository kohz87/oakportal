import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { automationOwnerByCtx, type AutomationOwnerEntry } from "./automation-owner-store";

// The narrow entry points accept only the ctx that makeAutomationCtx made for a step. A copy of that ctx has no entry and is refused,
// so a person's request cannot reach these paths by borrowing an automation's grants.
export function assertAutomationCtx(ctx: Ctx): AutomationOwnerEntry {
  const entry = automationOwnerByCtx.get(ctx);
  if (ctx.actor !== "system" || !entry) throw new PermissionError("Only an automation step can do this.");
  return entry;
}
