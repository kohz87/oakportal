import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";

// Contacts that were merged into another are not listed: the merge moved their records, so they are not restorable.
export async function loadDeletedContacts(ctx: Ctx): Promise<DeletedItem[]> {
  const scoped = getScopedDb(ctx);
  const merges = await scoped.contactMergeOperation.findMany({ select: { sourceContactIds: true } });
  const merged = merges.flatMap((merge) => merge.sourceContactIds);
  const rows = await scoped.contact.findMany({
    where: { deletedAt: { not: null }, ...(merged.length > 0 ? { id: { notIn: merged } } : {}) },
    select: { id: true, fullName: true, deletedAt: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  return rows.map((row) => ({
    kind: "contact",
    id: row.id,
    label: row.fullName,
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: null,
  }));
}
