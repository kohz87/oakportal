import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sectionPlace } from "@/lib/live-doc/section-place";
import { listSections } from "@/lib/templates/sections/list-sections";
import { pieceRanges } from "./piece-ranges";

// One change to the editor that brings it to this document: sections that came on are put in their place, those that went off are taken out,
// and the values follow. The rest of the text is not touched, so the cursor stays and one undo takes it all back.
export function putLiveDocument(state: EditorState, next: LiveDocument): Transaction {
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
  return tr.setDocAttribute("live", next.state);
}
