import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Score is asked and handed records by a signed-in person only. Agents, Score itself and system work are refused.
export function assertScorePerson(ctx: Ctx): string {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can send records to Score.");
  }
  return ctx.userId;
}
