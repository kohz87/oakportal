import type { EditorState, Transaction } from "@tiptap/pm/state";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { pieceRanges } from "./piece-ranges";

// Gives a new id to every section whose id is already in the document (a pasted copy), or null when all differ. The section that was there
// before keeps its id, wherever the copy was put, so references to it still hold. References inside the copies that point to a copied
// section follow the copy, and so does what stands under a copied heading; copied without its heading, it stands on its own.
export function renewPastedSections(transactions: readonly Transaction[], before: EditorState, after: EditorState): Transaction | null {
  if (!transactions.some((tr) => tr.docChanged)) return null;
  const sections = pieceRanges(after.doc).flatMap(({ attrs, from, to }) => (attrs ? [{ id: attrs.id, from, to }] : []));
  if (new Set(sections.map((one) => one.id)).size === sections.length) return null;
  // Where each section from before is now.
  const settled = new Map<string, number>();
  for (const { attrs, from } of pieceRanges(before.doc)) {
    if (attrs) settled.set(attrs.id, transactions.reduce((at, tr) => tr.mapping.map(at, 1), from));
  }
  const copies = sections.filter(({ id, from }) => {
    const same = sections.filter((one) => one.id === id);
    const original = same.find((one) => one.from === settled.get(id)) ?? same[0];
    return original?.from !== from;
  });
  const renewed = new Map<string, string>();
  const tr = after.tr;
  for (const copy of copies) {
    const id = newSectionId();
    if (!renewed.has(copy.id)) renewed.set(copy.id, id);
    tr.setNodeAttribute(copy.from, "id", id);
  }
  for (const { from } of copies) {
    const head = after.doc.nodeAt(from)!.attrs.partOf as string | null;
    if (head) tr.setNodeAttribute(from, "partOf", renewed.get(head) ?? null);
  }
  for (const copy of copies) {
    after.doc.nodesBetween(copy.from, copy.to, (node, pos) => {
      const id = node.type.name === OAK_REF ? renewed.get(String(node.attrs.sectionId)) : undefined;
      if (id) tr.setNodeAttribute(pos, "sectionId", id);
    });
  }
  return tr;
}
