import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";

export async function loadDeletedCompanies(ctx: Ctx): Promise<DeletedItem[]> {
  const rows = await getScopedDb(ctx).company.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true, name: true, deletedAt: true, deletedReason: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  return rows.map((row) => ({
    kind: "company",
    id: row.id,
    label: row.name,
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: row.deletedReason,
  }));
}
