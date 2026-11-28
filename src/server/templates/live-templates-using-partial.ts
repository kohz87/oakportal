import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { ScopedTx } from "@/server/rules/scoped-tx";

// Names of the live (not archived) templates whose document references the partial, read inside the caller's transaction.
export async function liveTemplatesUsingPartial(tx: ScopedTx, key: string): Promise<string[]> {
  const rows = await tx.documentTemplate.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { name: true, contentJson: true } });
  return rows.filter((row) => isTiptapNode(row.contentJson) && templatePartialKeys(row.contentJson).includes(key)).map((row) => row.name);
}
