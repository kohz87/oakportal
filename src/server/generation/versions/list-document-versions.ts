import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadRenewals } from "./load-renewals";

// Every kept version of a generated document, newest first: who, when and why, without the text. renewed: said of the one that was made from a newer text of the template than its batch was started with.
export async function listDocumentVersions(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "generation", "read");
  const rows = await getScopedDb(ctx).generatedDocumentVersion.findMany({
    where: { documentId, document: { deletedAt: null } },
    orderBy: { number: "desc" },
    select: { number: true, reason: true, restoredFrom: true, createdAt: true, savedById: true },
  });
  const names = await loadUserNames(ctx, rows.flatMap((row) => row.savedById ?? []));
  const renewals = (await loadRenewals(ctx, [documentId])).get(documentId) ?? [];
  // Each took effect in the first version made after it.
  const made = rows.filter(({ reason }) => reason === "made" || reason === "remade").reverse();
  const renewed = new Map(renewals.flatMap(({ at, text }) => made.filter(({ createdAt }) => createdAt >= at).slice(0, 1).map(({ number }) => [number, text] as const)));
  // savedByName is null for a version nobody signed and for someone no longer in the workspace.
  return rows.map(({ savedById, ...row }) => ({ ...row, renewed: renewed.get(row.number) ?? null, savedByName: names.get(savedById ?? "") ?? null }));
}
