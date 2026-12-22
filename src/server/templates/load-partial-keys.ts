import type { ScopedTx } from "@/lib/db/scoped-types";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";

// The standard clauses each live clause names in its own text, by reference name (clauses-within.ts follows them).
export async function loadPartialKeys(db: Pick<ScopedTx, "templatePartial">): Promise<Map<string, string[]>> {
  const rows = await db.templatePartial.findMany({ where: { deletedAt: null }, select: { name: true, contentJson: true } });
  return new Map(rows.map((row) => [row.name, isTiptapNode(row.contentJson) ? templatePartialKeys(row.contentJson) : []]));
}
