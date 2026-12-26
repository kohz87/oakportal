import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { drawNumbers } from "./draw-numbers";

export type SectionNumberState = { numbered: boolean; numberStop: boolean };

// A transaction with this key and a SectionNumberState turns the number on or off.
export const SECTION_NUMBER = new PluginKey<SectionNumberState>("sectionNumber");

// Draws the number 1 beside the text of one section of the library, where its template prints one. It is not part of the text.
export const SectionNumber = Extension.create({
  name: "sectionNumber",
  addProseMirrorPlugins() {
    return [
      new Plugin<SectionNumberState>({
        key: SECTION_NUMBER,
        state: { init: () => ({ numbered: false, numberStop: false }), apply: (tr, now) => (tr.getMeta(SECTION_NUMBER) as SectionNumberState | undefined) ?? now },
        props: {
          decorations: (state) => {
            const number = SECTION_NUMBER.getState(state);
            if (!number?.numbered) return null;
            const json = state.doc.toJSON() as TiptapNode;
            return DecorationSet.create(state.doc, drawNumbers(state.doc, json, [{ id: null, ...number, blocks: json.content ?? [] }]).decorations);
          },
        },
      }),
    ];
  },
});
