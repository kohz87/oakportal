import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { insertPlace } from "./insert-place";

// A transaction with this key shows (true) or hides where a field goes in.
export const INSERT_MARKER = new PluginKey<boolean>("insertMarker");

// While somebody looks for a field the cursor is in the menu, so the text shows itself where the field goes in: a line there, or a ground behind the words it takes the place of (insert-place.ts). It is only drawn, and takes no room.
export const InsertMarker = Extension.create({
  name: "insertMarker",
  addProseMirrorPlugins: () => [
    new Plugin<boolean>({
      key: INSERT_MARKER,
      state: { init: () => false, apply: (tr, was) => (tr.getMeta(INSERT_MARKER) as boolean | undefined) ?? was },
      props: {
        decorations: (state) => {
          if (!INSERT_MARKER.getState(state)) return null;
          const { from, to } = insertPlace(state);
          if (from !== to) return DecorationSet.create(state.doc, [Decoration.inline(from, to, { class: "tpl-insert-over" })]);
          const mark = () => Object.assign(document.createElement("span"), { className: "tpl-insert-mark" });
          return DecorationSet.create(state.doc, [Decoration.widget(from, mark, { key: "insert-mark", side: -1, ignoreSelection: true })]);
        },
      },
    }),
  ],
});
