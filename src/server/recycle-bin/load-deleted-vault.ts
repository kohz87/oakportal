import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";

export async function loadDeletedVault(ctx: Ctx): Promise<DeletedItem[]> {
  const rows = await getScopedDb(ctx).document.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true, fileName: true, deletedAt: true, deletedById: true, deletedReason: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  return rows.map((row) => ({
    kind: "vault",
    id: row.id,
    label: row.fileName,
    deletedAt: row.deletedAt as Date,
    deletedById: row.deletedById,
    reason: row.deletedReason,
  }));
}
