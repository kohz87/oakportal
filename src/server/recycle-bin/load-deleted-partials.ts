import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";

export async function loadDeletedPartials(ctx: Ctx): Promise<DeletedItem[]> {
  const rows = await getScopedDb(ctx).templatePartial.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true, name: true, displayName: true, deletedAt: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  return rows.map((row) => ({
    kind: "partial",
    id: row.id,
    label: row.displayName ?? row.name,
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: null,
  }));
}
