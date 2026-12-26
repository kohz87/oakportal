import type { EditorState, Transaction } from "@tiptap/pm/state";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import { titleOfText } from "@/lib/templates/sections/title-of-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { pieceRanges } from "./piece-ranges";

// Text that came to stand between the sections (pasted, or left behind) as an always-on section of its own, so that everything that prints is in the list; an empty line there goes. Null when there
// is none, or while the template is empty.
export function wrapLoosePieces(state: EditorState): Transaction | null {
  const { doc, schema, tr } = state;
  const pieces = pieceRanges(doc);
  const isBlank = (from: number, to: number) => {
    let blank = true;
    doc.nodesBetween(from, to, (node) => void (blank &&= !(node.isAtom && !node.isText) && !(node.isText && node.text!.trim() !== "")));
    return blank;
  };
  const loose = pieces.filter((one) => one.attrs === null);
  if (loose.length === 0 || (loose.length === pieces.length && isBlank(0, doc.content.size))) return null;
  for (const { from, to } of loose.reverse()) {
    if (isBlank(from, to)) tr.delete(from, to);
    else tr.replaceWith(from, to, schema.nodes[OAK_SECTION]!.create(newSectionAttrs(newSectionId(), titleOfText(doc.slice(from, to).content.toJSON() as TiptapNode[]) || "Text", "required"), doc.slice(from, to).content));
  }
  return tr;
}
