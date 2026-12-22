import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Only a signed-in person links a response to a record. Agents and Score never do, whatever their grants.
export function assertCanLinkResponse(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can link a response.");
  }
}
