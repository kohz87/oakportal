import type { Node as ProseNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { nodeFields } from "./node-fields";

type Place = { key: string | null; marks: DecorationSet };

// Give a transaction this with a field's key, or null, to mark the places of the box somebody is in.
export const LIVE_PLACE = new PluginKey<Place>("livePlace");

// Draws a ring round every place of the question whose box beside the text has the keyboard.
export function livePlace(): Plugin<Place> {
  const mark = (doc: ProseNode, key: string | null): Place => {
    const found: Decoration[] = [];
    if (key !== null) doc.descendants((node, pos) => void (node.isAtom && nodeFields(doc, pos).some((one) => one.key === key && !one.person) && found.push(Decoration.node(pos, pos + node.nodeSize, { class: "oak-field-on" }))));
    return { key, marks: DecorationSet.create(doc, found) };
  };
  return new Plugin<Place>({
    key: LIVE_PLACE,
    state: {
      init: () => ({ key: null, marks: DecorationSet.empty }),
      apply: (tr, now) => {
        const asked = tr.getMeta(LIVE_PLACE) as string | null | undefined;
        const key = asked === undefined ? now.key : asked;
        return key === now.key && !tr.docChanged ? now : mark(tr.doc, key);
      },
    },
    props: { decorations: (state) => LIVE_PLACE.getState(state)?.marks },
  });
}
