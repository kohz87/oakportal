import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { GoneTemplate } from "@/lib/templates/gone/gone-templates-text";
import { printsNothing } from "@/lib/templates/prints-nothing";

// Which of these templates cannot be used to make a document any more, with their names and why, in the order given (goneTemplatesText puts it in words). For anything that keeps template ids: a draft of a
// batch, a page that was open. Takes them out with chooseTemplates. No permission check: the callers have checked theirs.
export async function findGoneTemplates(ctx: Ctx, templateIds: readonly string[]): Promise<GoneTemplate[]> {
  if (templateIds.length === 0) return [];
  const rows = await getScopedDb(ctx).documentTemplate.findMany({ where: { id: { in: [...templateIds] } }, select: { id: true, name: true, isActive: true, deletedAt: true, content: true, contentJson: true, resolutionPreset: true } });
  return [...new Set(templateIds)].flatMap((id): GoneTemplate[] => {
    const row = rows.find((one) => one.id === id);
    if (!row) return [{ id, name: null, why: "gone" }];
    if (row.deletedAt) return [{ id, name: row.name, why: "bin" }];
    if (!row.isActive) return [{ id, name: row.name, why: "off" }];
    return printsNothing(row) ? [{ id, name: row.name, why: "empty" }] : [];
  });
}
