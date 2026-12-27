import { Fragment } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { pieceRows } from "./piece-rows";
import { sectionStep } from "./section-step";

// Puts sections in the place of one of the list, with what stands under its heading, and chooses the first of them. Null when it is not there.
export function replaceSection(state: EditorState, id: string, parts: readonly SectionNode[]): Transaction | null {
  const [head, ...under] = pieceRows(state.doc).find(([first]) => first.attrs.id === id) ?? [];
  if (!head || parts.length === 0) return null;
  const nodes = Fragment.fromArray(parts.map((part) => state.schema.nodeFromJSON(part)));
  const tr = state.tr;
  for (const { from, to } of [...under].sort((a, b) => b.from - a.from)) tr.delete(from, to);
  return sectionStep(tr.replaceWith(tr.mapping.map(head.from), tr.mapping.map(head.to, -1), nodes), parts[0]!.attrs.id);
}
