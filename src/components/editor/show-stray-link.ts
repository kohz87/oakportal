import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { bringIntoSight } from "./bring-into-sight";
import { strayLinkPlace } from "./stray-link-place";

// Selects the link to a section that can't print where it stands, and brings it into sight. Its section is chosen with it.
export function showStrayLink(editor: Editor): void {
  const place = strayLinkPlace(editor.state.doc);
  if (!place) return;
  const { view, state } = editor;
  view.dispatch(state.tr.setSelection(place.isBlock ? NodeSelection.create(state.doc, place.from) : TextSelection.create(state.doc, place.from, place.to)));
  view.focus();
  bringIntoSight({ top: view.coordsAtPos(place.from).top, bottom: view.coordsAtPos(place.to, -1).bottom });
}
