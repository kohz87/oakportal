import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";

// Whether "Remove all but…" is offered: what assertMayClear asks for, as a yes or no.
export async function mayClear(ctx: Ctx): Promise<boolean> {
  if (ctx.actor !== "person" || ctx.userId === null) return false;
  const all = await Promise.all([hasPermission(ctx, "templates", "delete"), hasPermission(ctx, "partials", "delete"), hasPermission(ctx, "bin", "delete")]);
  return all.every(Boolean);
}
