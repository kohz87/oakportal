import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";

// Every kept version of a template, newest first: who, when, why and from where, without the text.
export async function listTemplateVersions(ctx: Ctx, templateId: string) {
  await requirePermission(ctx, "templates", "read");
  const rows = await getScopedDb(ctx).documentTemplateVersion.findMany({
    where: { templateId, template: { deletedAt: null } },
    orderBy: { version: "desc" },
    select: { version: true, reason: true, restoredFrom: true, details: true, createdAt: true, savedById: true },
  });
  const names = await loadUserNames(ctx, rows.flatMap((row) => row.savedById ?? []));
  // savedByName is null for a version nobody signed and for someone no longer in the workspace.
  return rows.map(({ savedById, ...row }) => ({ ...row, savedByName: names.get(savedById ?? "") ?? null }));
}
