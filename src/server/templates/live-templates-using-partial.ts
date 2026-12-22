import type { ScopedTx } from "@/lib/db/scoped-types";
import { clausesWithin } from "@/lib/templates/clauses-within";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { loadPartialKeys } from "./load-partial-keys";

// The live (not archived) templates that print the partial: their text names it, or names a partial that does. Give the caller's transaction,
// or the scoped client outside one.
export async function liveTemplatesUsingPartial(db: Pick<ScopedTx, "documentTemplate" | "templatePartial">, key: string): Promise<{ id: string; name: string }[]> {
  const keysOf = await loadPartialKeys(db);
  const rows = await db.documentTemplate.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, contentJson: true } });
  return rows.filter((row) => isTiptapNode(row.contentJson) && clausesWithin(templatePartialKeys(row.contentJson), keysOf).has(key)).map(({ id, name }) => ({ id, name }));
}
