import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { pieceRows } from "./piece-rows";
import { replaceSection } from "./replace-section";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Gives a section of the list, with what stands under its heading, other settings (parts, from set-group-attrs.ts). Its words are only touched when its heading comes to stand apart, or its text to be one
// again. One that is switched off leaves the paper, so it is not chosen any more. Null when it is not there.
export function setSection(state: EditorState, id: string, parts: readonly SectionNode[]): Transaction | null {
  const row = pieceRows(state.doc).find(([head]) => head.attrs.id === id);
  if (!row) return null;
  if (row.map(({ attrs }) => attrs.id).join() !== parts.map(({ attrs }) => attrs.id).join()) return replaceSection(state, id, parts);
  const tr = parts.reduce((all, part, at) => all.setNodeMarkup(row[at]!.from, undefined, state.schema.nodeFromJSON({ ...part, content: undefined }).attrs), state.tr);
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  return sectionStep(tr, parts[0]?.attrs.use === "off" && chosen === id ? null : chosen);
}
