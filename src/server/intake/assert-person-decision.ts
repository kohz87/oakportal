import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Only a signed-in person decides intake items. Agents and Score can propose, never accept or apply.
export function assertPersonDecision(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can decide intake items.");
  }
}
