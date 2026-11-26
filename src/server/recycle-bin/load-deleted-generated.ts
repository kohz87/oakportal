import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";

export async function loadDeletedGenerated(ctx: Ctx): Promise<DeletedItem[]> {
  const rows = await getScopedDb(ctx).generatedDocument.findMany({
    // Drafts the system retired itself (a failed agreement draft) are clean-up, not user deletions, so they are not listed.
    where: { deletedAt: { not: null }, discardedBySystem: false },
    select: { id: true, title: true, deletedAt: true },
    orderBy: { deletedAt: "desc" },
    take: BIN_LIST_LIMIT,
  });
  return rows.map((row) => ({
    kind: "generated",
    id: row.id,
    label: row.title,
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: null,
  }));
}
