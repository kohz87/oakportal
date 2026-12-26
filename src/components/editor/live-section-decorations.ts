import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { sectionPlace } from "@/lib/live-doc/section-place";
import { rowOfSection } from "@/lib/live-doc/sections/row-of-section";
import { drawOffSection } from "./draw-off-section";
import { pieceRanges } from "./piece-ranges";
import { SECTION_VIEW } from "./section-view";

// Marks on the paper of a made document what its list of sections marks: the chosen section and the one under the mouse, each with every person's copy of it. One that is off is not on the paper; while
// it is chosen its words show in its place, to read only.
export function liveSectionDecorations(state: EditorState): DecorationSet {
  const { chosen = null, hot = null } = SECTION_VIEW.getState(state) ?? {};
  const live = state.doc.attrs.live as LiveState | null;
  if (!live || (chosen === null && hot === null)) return DecorationSet.empty;
  const pieces = pieceRanges(state.doc);
  const found: Decoration[] = [];
  for (const { attrs, from, to } of pieces) {
    const row = attrs && rowOfSection(live, attrs.id);
    if (row !== null && (row === chosen || row === hot)) found.push(Decoration.node(from, to, { class: row === chosen ? "tpl-sec-on" : "tpl-sec-hot" }));
  }
  const ids = pieces.map(({ attrs }) => attrs?.id ?? "");
  for (const id of live.sectionOrder) {
    const { on, parked, pattern } = live.sections[id]!;
    // A repeated one is shown once, as its pattern, not for each person.
    if (on || (!pattern && rowOfSection(live, id) !== chosen) || (pattern && id !== chosen)) continue;
    if (!pattern && live.sections[chosen!]?.pattern) continue;
    const at = pieces[sectionPlace(ids, live.sectionOrder, id)]?.from ?? state.doc.content.size;
    found.push(Decoration.widget(at, () => drawOffSection(state.schema, live, parked), { side: -1, ignoreSelection: true }));
  }
  return DecorationSet.create(state.doc, found);
}
