import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Template and partial changes are made by a signed-in person, never by an agent. Returns the user id.
export function requirePersonWriter(ctx: Ctx): string {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change document templates.");
  if (ctx.userId === null) throw new PermissionError("Sign in to change document templates.");
  return ctx.userId;
}
