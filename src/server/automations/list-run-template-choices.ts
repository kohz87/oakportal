import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// The templates to choose from for a step whose own is gone: those in use, by name. Null for somebody who may not read templates.
export async function listRunTemplateChoices(ctx: Ctx): Promise<{ id: string; name: string }[] | null> {
  if (!(await hasPermission(ctx, "templates", "read"))) return null;
  return getScopedDb(ctx).documentTemplate.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}
