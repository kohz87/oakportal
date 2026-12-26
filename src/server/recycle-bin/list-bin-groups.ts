import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { BIN_GROUP_ACTIONS, binGroupRecordSchema } from "@/server/templates/clear/bin-group-schema";

export type BinGroup = { id: string; cleared: boolean; templates: number; sections: number; deletedByName: string; deletedAt: Date };

// The templates and sections that went to the recycle bin together, newest first, each with how many of it are still there. One with a single record left is only in the list. Shown to
// somebody who may see both kinds.
export async function listBinGroups(ctx: Ctx): Promise<BinGroup[]> {
  await requirePermission(ctx, "bin", "read");
  if (!(await hasPermission(ctx, "templates", "read")) || !(await hasPermission(ctx, "partials", "read"))) return [];
  const db = getScopedDb(ctx);
  const [templates, sections] = await Promise.all([
    db.documentTemplate.findMany({ where: { deletedAt: { not: null } }, select: { id: true, deletedAt: true } }),
    db.templatePartial.findMany({ where: { deletedAt: { not: null } }, select: { id: true, deletedAt: true } }),
  ]);
  const timeOf = new Map([...templates, ...sections].map((one) => [one.id, one.deletedAt!.getTime()]));
  // A group is still here only while two of its records have its own moment, however long ago that was and whatever was moved since.
  const seen = new Set<number>();
  const shared = new Set([...timeOf.values()].filter((time) => seen.has(time) || !seen.add(time)));
  if (shared.size === 0) return [];
  const entries = await db.auditLog.findMany({
    where: { resource: "bin", action: { in: [...BIN_GROUP_ACTIONS] }, OR: [...shared].map((time) => ({ after: { path: ["deletedAt"], equals: new Date(time).toISOString() } })) },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    select: { resourceId: true, action: true, actorName: true, after: true },
  });
  return entries.flatMap(({ resourceId, action, actorName, after }) => {
    const group = binGroupRecordSchema.safeParse(after);
    if (!group.success || resourceId === null) return [];
    const deletedAt = new Date(group.data.deletedAt);
    const left = (ids: readonly string[]) => ids.filter((id) => timeOf.get(id) === deletedAt.getTime()).length;
    const counts = { templates: left(group.data.templateIds), sections: left(group.data.sectionIds) };
    return counts.templates + counts.sections > 1 ? [{ id: resourceId, cleared: action === "TEMPLATES_CLEARED", ...counts, deletedByName: actorName, deletedAt }] : [];
  });
}
