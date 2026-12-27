import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { cancelledLetterWhere } from "@/server/generation/cancelled-letter-where";
import { listedLetterWhere } from "@/server/generation/listed-letter-where";
import { loadCompanyNames } from "@/server/vault/load-company-names";

// Up to `limit` generated documents (not archived or deleted) whose title contains the text, newest first, with the company name for
// the second line. Needs generation:read and stays inside the workspace.
export async function paletteGeneratedDocuments(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "generation", "read");
  const rows = await getScopedDb(ctx).generatedDocument.findMany({
    where: { deletedAt: null, ...listedLetterWhere(), AND: { NOT: cancelledLetterWhere() }, status: { not: "ARCHIVED" }, title: { contains: escapeLike(search), mode: "insensitive" } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: limit,
    select: { id: true, title: true, status: true, companyId: true },
  });
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return rows.map((row) => ({ id: row.id, title: row.title, status: row.status, companyName: row.companyId ? (names.get(row.companyId) ?? null) : null }));
}
