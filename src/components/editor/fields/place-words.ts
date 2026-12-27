import type { EditorState } from "@tiptap/pm/state";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { SECTION_VIEW } from "../section-view";
import { editorFieldNames } from "./editor-field-names";
import { insertPlace } from "./insert-place";

const LAST = /(?:\{\{[^{}]*\}\}|[^\s{}]+)\s*$/u;

// Where a field goes in (insert-place.ts), in words, for a window so narrow that the menu lies over the marker.
export function placeWords(state: EditorState): string {
  const { from, to } = insertPlace(state);
  const short = (words: string) => "“" + ([...words].length > 40 ? [...words].slice(0, 39).join("") + "…" : words) + "”";
  if (from !== to) return "Goes in the place of " + short(state.doc.textBetween(from, to, " ").trim());
  const $at = state.doc.resolve(from);
  const last = LAST.exec($at.parent.isTextblock ? state.doc.textBetween($at.start(), from, undefined, " ") : "")?.[0].trim();
  if (!last) return "Goes in at the start of the line";
  const names = editorFieldNames(state.doc, SECTION_VIEW.getState(state)?.words ?? new Map());
  return "Goes in after " + short(last.replace(/^\{\{([^{}]*)\}\}$/, (_, key: string) => fieldPlaceholder(key.trim(), null, names.get(key.trim()))));
}
