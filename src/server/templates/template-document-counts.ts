import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// How many generated documents each template has made, keyed by template id.
export async function templateDocumentCounts(ctx: Ctx): Promise<Map<string, number>> {
  await requirePermission(ctx, "templates", "read");
  const groups = await getScopedDb(ctx).generatedDocument.groupBy({
    by: ["templateId"],
    where: { deletedAt: null, templateId: { not: null } },
    _count: { _all: true },
  });
  const counts = new Map<string, number>();
  for (const group of groups) if (group.templateId) counts.set(group.templateId, group._count._all);
  return counts;
}
