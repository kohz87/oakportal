import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ownRule } from "@/lib/templates/sections/parts/own-rule";
import { pieceRows } from "./piece-rows";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Changes settings of a section of the list. What stands under its heading starts as the heading does, unless a rule of its own decides it. One that is switched off leaves the paper, so it is not
// chosen any more. Null when it is not there.
export function changeSection(state: EditorState, id: string, changes: Partial<Omit<SectionAttrs, "id">>): Transaction | null {
  const [head, ...parts] = pieceRows(state.doc).find(([first]) => first.attrs.id === id) ?? [];
  if (!head) return null;
  const tr = Object.entries(changes).reduce((all, [name, value]) => all.setNodeAttribute(head.from, name, value), state.tr);
  if (changes.use) for (const { attrs, from } of parts) if (ownRule(attrs) === null) tr.setNodeAttribute(from, "use", changes.use);
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  return sectionStep(tr, changes.use === "off" && chosen === id ? null : chosen);
}
