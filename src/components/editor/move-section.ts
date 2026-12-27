import { Fragment } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { pieceRows } from "./piece-rows";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Moves a section, with what stands under its heading, to another place of the list, counted from 0 as the list is after it. Null when it is there already.
export function moveSection(state: EditorState, id: string, index: number): Transaction | null {
  const rows = pieceRows(state.doc);
  const was = rows.findIndex(([head]) => head.attrs.id === id);
  const row = rows[was];
  if (!row || index === was || index < 0 || index >= rows.length) return null;
  const moved = row.reduce((all, { from, to }) => all.append(state.doc.slice(from, to).content), Fragment.empty);
  // Taken out first, so the place to put it is counted without it.
  const tr = state.tr;
  for (const { from, to } of [...row].sort((a, b) => b.from - a.from)) tr.delete(from, to);
  const target = index < was ? rows[index]![0].from : rows[index]!.at(-1)!.to;
  tr.insert(tr.mapping.map(target), moved);
  return sectionStep(tr, SECTION_VIEW.getState(state)?.chosen ?? null);
}
