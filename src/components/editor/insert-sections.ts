import { Fragment } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";

// Puts sections in the template so that the first is number index of the list (0 is the first place), and chooses it when it is the only one. An empty template becomes them.
export function insertSections(state: EditorState, sections: readonly SectionNode[], index: number): Transaction {
  const nodes = Fragment.from(sections.map((one) => state.schema.nodeFromJSON(one)));
  nodes.forEach((node) => node.check());
  const pieces = pieceRanges(state.doc);
  const isEmpty = pieces.every((one) => one.attrs === null) && state.doc.textContent.trim() === "";
  const at = pieces[index]?.from ?? state.doc.content.size;
  const tr = isEmpty ? state.tr.replaceWith(0, state.doc.content.size, nodes) : state.tr.insert(at, nodes);
  return sectionStep(tr, sections.length === 1 ? sections[0]!.attrs.id : null);
}
