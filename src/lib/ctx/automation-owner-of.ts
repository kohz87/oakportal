import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { automationOwnerByCtx } from "./automation-owner-store";

// The member an automation step acts for, read from the ctx makeAutomationCtx made for that step. Any other ctx (a copy, a person's request)
// has no entry and is refused, so borrowing an automation's grants never gives its owner.
export function automationOwnerOf(ctx: Ctx): string {
  const entry = automationOwnerByCtx.get(ctx);
  if (ctx.actor !== "system" || !entry) throw new PermissionError("Only an automation step can do this.");
  return entry.ownerUserId;
}
