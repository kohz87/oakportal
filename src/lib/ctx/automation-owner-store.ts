import type { Ctx } from "@/lib/ctx/types";

// Who a system ctx made by makeAutomationCtx acts for. Kept in a module-private WeakMap keyed by the ctx object (like the
// system grants), so a spread copy of the ctx has no entry and no owner. automationOwnerOf reads it.
export interface AutomationOwnerEntry {
  automationId: string;
  ownerUserId: string;
  runId: string;
}

export const automationOwnerByCtx = new WeakMap<Ctx, AutomationOwnerEntry>();
