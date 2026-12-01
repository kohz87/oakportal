import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadCompanyNames } from "@/server/vault/load-company-names";
import { searchableTerm } from "@/server/vault/searchable-term";

// Up to `limit` vault documents (latest version, not deleted) whose file name contains the text, newest first. Only the name is searched
// here (page text has its own search in the vault), and a text that is an ID number finds nothing, as in the vault. File names come
// back masked. Needs vault:read and stays inside the workspace.
export async function paletteVaultDocuments(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "vault", "read");
  const term = searchableTerm(search);
  if (term === null) return [];
  const rows = await getScopedDb(ctx).document.findMany({
    where: { deletedAt: null, isLatest: true, fileName: { contains: escapeLike(term), mode: "insensitive" } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit,
    select: { id: true, fileName: true, category: true, companyId: true },
  });
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return rows.map((row) => ({
    id: row.id,
    fileName: maskIdText(row.fileName),
    category: row.category,
    companyName: row.companyId ? (names.get(row.companyId) ?? null) : null,
  }));
}
