import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { VaultFolderGroup } from "./count-vault-folders";

// Every live, latest document of one client counted by category and document type, in one grouped query (no row cap, so a
// client with thousands of documents still gets true folder counts). The folders are worked out from these groups.
export async function loadVaultFolderGroups(ctx: Ctx, companyId: string): Promise<VaultFolderGroup[]> {
  await requirePermission(ctx, "vault", "read");
  const groups = await getScopedDb(ctx).document.groupBy({
    by: ["category", "documentType"],
    where: { companyId, deletedAt: null, isLatest: true },
    _count: { _all: true },
  });
  return groups.map((group) => ({ category: group.category, documentType: group.documentType, count: group._count._all }));
}
