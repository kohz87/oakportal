import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sectionPlace } from "@/lib/live-doc/section-place";
import { listSections } from "@/lib/templates/sections/list-sections";
import { pieceRanges } from "./piece-ranges";

// One change to the editor that brings it to this document: sections that came on are put in their place, those that went off are taken out,
// and the values follow. The rest of the text is not touched, so the cursor stays and one undo takes it all back. read: the document was read again, so a section may stand somewhere
// else (a resolution that was moved) or say something else (their subject line) than here.
export function putLiveDocument(state: EditorState, next: LiveDocument, read = false): Transaction {
  const tr = state.tr;
  const idsNow = () => pieceRanges(tr.doc).map((piece) => piece.attrs?.id ?? "");
  const wanted = listSections(next.doc);
  for (const node of wanted) {
    if (idsNow().includes(node.attrs.id)) continue;
    const at = sectionPlace(idsNow(), next.state.sectionOrder, node.attrs.id);
    const ranges = pieceRanges(tr.doc);
    tr.insert(ranges[at]?.from ?? tr.doc.content.size, state.schema.nodeFromJSON(node));
  }
  for (const id of idsNow()) {
    if (id === "" || wanted.some((node) => node.attrs.id === id)) continue;
    const range = pieceRanges(tr.doc).find((piece) => piece.attrs?.id === id)!;
    tr.delete(range.from, range.to);
  }
  if (read) {
    const nodes = wanted.map((node) => state.schema.nodeFromJSON(node));
    if (idsNow().join() !== wanted.map((node) => node.attrs.id).join()) tr.replaceWith(0, tr.doc.content.size, nodes);
    else
      for (const [at, node] of nodes.entries()) {
        const range = pieceRanges(tr.doc)[at]!;
        if (!tr.doc.nodeAt(range.from)!.eq(node)) tr.replaceWith(range.from, range.to, node);
      }
  }
  return tr.setDocAttribute("live", next.state);
}
