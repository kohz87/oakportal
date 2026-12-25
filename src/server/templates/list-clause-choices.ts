import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { ClauseChoice } from "@/lib/templates/resolutions/clause-choice";

// The standard clauses a resolution can be made from, those filed under resolutions first, each group by name.
export async function listClauseChoices(ctx: Ctx): Promise<ClauseChoice[]> {
  await requirePermission(ctx, "partials", "read");
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, displayName: true, description: true, header: true, category: true } });
  return rows
    .map(({ id, name, displayName, description, header, category }) => {
      const shown = displayName?.trim() || name;
      return { id, name: shown, heading: header?.trim() || shown, about: description?.trim() ?? "", forResolutions: category === "RESOLUTION" };
    })
    .sort((a, b) => Number(b.forResolutions) - Number(a.forResolutions) || a.name.localeCompare(b.name));
}
