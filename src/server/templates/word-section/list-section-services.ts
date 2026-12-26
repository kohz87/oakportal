import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The live services whose scope of work a section is, by name: what a change to it reaches besides the templates.
export async function listSectionServices(ctx: Ctx, sectionId: string): Promise<string[]> {
  await requirePermission(ctx, "partials", "read");
  const rows = await getScopedDb(ctx).serviceVariant.findMany({ where: { sowPartialId: sectionId, deletedAt: null }, orderBy: { name: "asc" }, select: { name: true } });
  return rows.map((row) => row.name);
}
