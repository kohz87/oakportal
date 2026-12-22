import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";

// Every kept version of a generated document, newest first: who, when and why, without the text.
export async function listDocumentVersions(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "generation", "read");
  const rows = await getScopedDb(ctx).generatedDocumentVersion.findMany({
    where: { documentId, document: { deletedAt: null } },
    orderBy: { number: "desc" },
    select: { number: true, reason: true, restoredFrom: true, createdAt: true, savedById: true },
  });
  const names = await loadUserNames(ctx, rows.flatMap((row) => row.savedById ?? []));
  // savedByName is null for a version nobody signed and for someone no longer in the workspace.
  return rows.map(({ savedById, ...row }) => ({ ...row, savedByName: names.get(savedById ?? "") ?? null }));
}
