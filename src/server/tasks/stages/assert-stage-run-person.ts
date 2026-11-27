import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Stage actions reach clients or other systems (a form link, a request, Score), so only a signed-in person starts them.
// Agents never start them: they report back or propose on the task instead.
export function assertStageRunPerson(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can start this stage action.");
  }
}
