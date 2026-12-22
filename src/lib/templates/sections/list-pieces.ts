import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "./is-section-node";
import type { SectionNode } from "./sectioned-doc-schema";

// One part of the top level: a section, or a run of blocks outside any section (section is null; such text always prints).
// from is the index of its first block in the document, blocks its own content.
export type DocPiece = { section: SectionNode | null; from: number; blocks: readonly TiptapNode[] };

// The top level of a document in order. Every block belongs to exactly one piece.
export function listPieces(doc: TiptapNode): DocPiece[] {
  const pieces: { section: SectionNode | null; from: number; blocks: TiptapNode[] }[] = [];
  (doc.content ?? []).forEach((node, index) => {
    const last = pieces.at(-1);
    if (isSectionNode(node)) pieces.push({ section: node, from: index, blocks: node.content ?? [] });
    else if (last && !last.section) last.blocks.push(node);
    else pieces.push({ section: null, from: index, blocks: [node] });
  });
  return pieces;
}
