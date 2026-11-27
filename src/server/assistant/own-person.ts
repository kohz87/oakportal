import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// A saved conversation belongs to the signed-in person and nobody else (Admins included). Agents and system work are refused.
export function ownPerson(ctx: Ctx): string {
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Sign in to use your saved conversations.");
  return ctx.userId;
}
