import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedKind } from "./deleted-kinds";

// How many records of one kind are in the bin, all of them (the list itself loads only the newest of each kind). The conditions match the
// loaders: a contact merged into another is not a deleted contact, and a generated document the system discarded is not listed.
export async function countDeletedKind(ctx: Ctx, kind: DeletedKind): Promise<number> {
  const scoped = getScopedDb(ctx);
  const deleted = { deletedAt: { not: null } };
  if (kind === "company") return scoped.company.count({ where: deleted });
  if (kind === "vault") return scoped.document.count({ where: deleted });
  if (kind === "template") return scoped.documentTemplate.count({ where: deleted });
  if (kind === "partial") return scoped.templatePartial.count({ where: deleted });
  if (kind === "form") return scoped.form.count({ where: deleted });
  if (kind === "generated") return scoped.generatedDocument.count({ where: { ...deleted, discardedBySystem: false } });
  const merges = await scoped.contactMergeOperation.findMany({ select: { sourceContactIds: true } });
  const merged = merges.flatMap((merge) => merge.sourceContactIds);
  return scoped.contact.count({ where: { ...deleted, ...(merged.length > 0 ? { id: { notIn: merged } } : {}) } });
}
