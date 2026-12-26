import type { ScopedTx } from "@/lib/db/scoped-types";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readLetter } from "@/lib/templates/letter/read-letter";
import type { PartialMap } from "@/lib/templates/render-types";
import { repairSections } from "../convert-word/repair-sections";

export type Clauses = { docs: PartialMap; labelOf: (name: string) => string };

// Every live standard clause: its published wording by reference name, and the name a person sees.
export async function loadClauses(db: Pick<ScopedTx, "templatePartial" | "documentTemplateVersion">): Promise<Clauses> {
  const rows = await repairSections(db, await db.templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, displayName: true, contentJson: true } }));
  const labels = new Map(rows.map((row) => [row.name, row.displayName ?? row.name]));
  return { docs: new Map(rows.map((row) => [row.name, isTiptapNode(row.contentJson) ? readLetter(row.contentJson) : EMPTY_TEMPLATE_DOC])), labelOf: (name) => labels.get(name) ?? name };
}
