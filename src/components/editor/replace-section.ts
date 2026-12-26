import { Fragment } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";

// Puts sections in the place of one of the list, and chooses the first of them. Null when it is not there.
export function replaceSection(state: EditorState, id: string, parts: readonly SectionNode[]): Transaction | null {
  const piece = pieceRanges(state.doc).find((one) => one.attrs?.id === id);
  if (!piece || parts.length === 0) return null;
  const nodes = Fragment.fromArray(parts.map((part) => state.schema.nodeFromJSON(part)));
  return sectionStep(state.tr.replaceWith(piece.from, piece.to, nodes), parts[0]!.attrs.id);
}
