import { Fragment, type Node as ProseNode } from "@tiptap/pm/model";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sectionPlace } from "@/lib/live-doc/section-place";
import { listSections } from "@/lib/templates/sections/list-sections";
import { pieceRanges } from "./piece-ranges";

// One change to the editor that brings it to this document: sections that came on are put in their place, those that went off are taken out, those that stand elsewhere are moved, and the values
// follow. The rest of the text is not touched, so the cursor stays with its words and one undo takes it all back. read: the document was read again, so a section may say something else (their
// subject line) than here.
export function putLiveDocument(state: EditorState, next: LiveDocument, read = false): Transaction {
  const tr = state.tr;
  const idsNow = () => pieceRanges(tr.doc).map((piece) => piece.attrs?.id ?? "");
  const wanted = listSections(next.doc);
  const order = wanted.map((node) => node.attrs.id);
  const nodeOf = (id: string) => state.schema.nodeFromJSON(wanted.find((node) => node.attrs.id === id)!);
  // The section the cursor is in, and how far in: a move takes the cursor along.
  const at = pieceRanges(state.doc).find((piece) => state.selection.from >= piece.from && state.selection.to <= piece.to);
  const [start, end] = at ? [state.selection.from - at.from, state.selection.to - at.from] : [0, 0];
  const keepCursor = () => {
    const now = pieceRanges(tr.doc).find((piece) => piece.attrs && piece.attrs.id === at?.attrs?.id);
    if (now && state.selection instanceof TextSelection) tr.setSelection(TextSelection.create(tr.doc, now.from + start, now.from + end));
    else if (now) tr.setSelection(Selection.near(tr.doc.resolve(now.from + start)));
  };
  // A text that gets its first sections, or loses the last of them, is another kind of document.
  if (idsNow().includes("") !== (wanted.length === 0)) {
    tr.replaceWith(0, tr.doc.content.size, Fragment.from((next.doc.content ?? []).map((node) => state.schema.nodeFromJSON(node))));
    return tr.setDocAttribute("live", next.state);
  }
  for (const node of wanted) {
    if (idsNow().includes(node.attrs.id)) continue;
    const place = sectionPlace(idsNow(), next.state.sectionOrder, node.attrs.id);
    const ranges = pieceRanges(tr.doc);
    tr.insert(ranges[place]?.from ?? tr.doc.content.size, nodeOf(node.attrs.id));
  }
  for (const id of idsNow()) {
    if (id === "" || order.includes(id)) continue;
    const range = pieceRanges(tr.doc).find((piece) => piece.attrs?.id === id)!;
    tr.delete(range.from, range.to);
  }
  if (order.length > 0 && idsNow().join() !== order.join()) {
    const here = new Map<string, ProseNode>();
    tr.doc.forEach((node) => void here.set(String(node.attrs.id), node));
    tr.replaceWith(0, tr.doc.content.size, order.map((id) => here.get(id) ?? nodeOf(id)));
    keepCursor();
  }
  if (read) {
    for (const [index, id] of order.entries()) {
      const range = pieceRanges(tr.doc)[index]!;
      const node = nodeOf(id);
      if (!tr.doc.nodeAt(range.from)!.eq(node)) tr.replaceWith(range.from, range.to, node);
    }
  }
  return tr.setDocAttribute("live", next.state);
}
