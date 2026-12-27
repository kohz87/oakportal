import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { editorFieldNames } from "./fields/editor-field-names";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SECTION_VIEW } from "./section-view";
import { tokenDecorations } from "./token-decorations";

const NO_WORDS: ReadonlyMap<string, TiptapNode> = new Map();
const KEY = new PluginKey("fieldTokenHighlight");

// Shows each {{field}} in a template as it looks in a document being filled in: its plain name on green, with its code in the tooltip. The stored text is unchanged. A repeat
// or a partial keeps its code, which says what it does.
export const FieldTokenHighlight = Extension.create({
  name: "fieldTokenHighlight",
  addProseMirrorPlugins() {
    const { editor } = this;
    return [new Plugin({ key: KEY, props: { decorations: (state) => tokenDecorations(state, editor.isFocused, editorFieldNames(state.doc, SECTION_VIEW.getState(state)?.words ?? NO_WORDS)) } })];
  },
});
