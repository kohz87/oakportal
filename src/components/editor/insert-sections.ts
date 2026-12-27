import { Fragment } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { headIds } from "@/lib/templates/sections/parts/head-ids";
import { pieceRanges } from "./piece-ranges";
import { pieceRows } from "./piece-rows";
import { sectionStep } from "./section-step";

// Puts sections in the template so that the first is number index of the list (0 is the first place), and chooses it when it is the only one. An empty template becomes them.
export function insertSections(state: EditorState, sections: readonly SectionNode[], index: number): Transaction {
  const nodes = Fragment.from(sections.map((one) => state.schema.nodeFromJSON(one)));
  nodes.forEach((node) => node.check());
  const pieces = pieceRanges(state.doc);
  const isEmpty = pieces.every((one) => one.attrs === null) && state.doc.textContent.trim() === "";
  const at = pieceRows(state.doc)[index]?.[0].from ?? state.doc.content.size;
  const rows = [...new Set(headIds(sections.map(({ attrs }) => attrs)).values())];
  const tr = isEmpty ? state.tr.replaceWith(0, state.doc.content.size, nodes) : state.tr.insert(at, nodes);
  return sectionStep(tr, rows.length === 1 ? rows[0]! : null);
}
