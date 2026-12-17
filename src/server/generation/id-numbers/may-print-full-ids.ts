import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";

// True only for a signed-in person who may generate documents and read companies. Agents and system runs get masked numbers.
export async function mayPrintFullIds(ctx: Ctx): Promise<boolean> {
  if (ctx.actor !== "person" || ctx.userId === null) return false;
  if (!(await hasPermission(ctx, "generation", "update"))) return false;
  return hasPermission(ctx, "companies", "read");
}
