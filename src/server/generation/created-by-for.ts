import type { Ctx } from "@/lib/ctx/types";
import { automationOwnerOf } from "@/lib/ctx/automation-owner-of";

// Who a generated document is recorded as made by: the person in the session, or for an automation step, the member it acts for.
export function createdByFor(ctx: Ctx): string {
  return ctx.userId ?? automationOwnerOf(ctx);
}
