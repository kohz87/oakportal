import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Mail to the public goes out only on a signed-in person's decision. Agents and Score are refused.
export function assertFormsPerson(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can email a form reminder.");
  }
}
