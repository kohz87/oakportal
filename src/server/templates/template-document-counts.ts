import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";

// How many generated documents each template has made, keyed by template id. Generated documents belong to generation:read, so
// a person with templates:read alone sees no counts (an empty map) rather than totals taken from documents they cannot open.
export async function templateDocumentCounts(ctx: Ctx): Promise<Map<string, number>> {
  await requirePermission(ctx, "templates", "read");
  if (!(await hasPermission(ctx, "generation", "read"))) return new Map();
  const groups = await getScopedDb(ctx).generatedDocument.groupBy({
    by: ["templateId"],
    where: { deletedAt: null, templateId: { not: null } },
    _count: { _all: true },
  });
  const counts = new Map<string, number>();
  for (const group of groups) if (group.templateId) counts.set(group.templateId, group._count._all);
  return counts;
}
