import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// A specimen belongs to the signed-in person and nobody else. Agents and system work are refused.
export function ownUserId(ctx: Ctx): string {
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Sign in to manage your signature.");
  return ctx.userId;
}
