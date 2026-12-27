import { Node } from "@tiptap/core";
import type { Decoration } from "@tiptap/pm/view";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import { FIELD_DATA, readFieldAttrs } from "./read-field-attrs";

// What live-decorations.ts tells the field to show.
export type FieldShown = { fieldText: string };

// A live field, one piece inside a line. It holds only its key; the value is written on it from the document's values, so a changed value
// shows everywhere at once. Typing over it puts plain text in its place.
export const FieldNode = Node.create({
  name: OAK_FIELD,
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { key: { default: null, rendered: false }, person: { default: null, rendered: false } };
  },
  parseHTML() {
    return [{ tag: "span[" + FIELD_DATA + "]", getAttrs: (element) => readFieldAttrs(element) ?? false }];
  },
  renderHTML({ node }) {
    return ["span", { [FIELD_DATA]: JSON.stringify(node.attrs) }];
  },
  addNodeView() {
    return ({ node, decorations }) => {
      const dom = document.createElement("span");
      dom.contentEditable = "false";
      dom.addEventListener("animationend", () => dom.classList.remove("oak-field-now"));
      let shown: string | null = null;
      const paint = (list: readonly Decoration[]) => {
        const text = list.map((one) => (one.spec as Partial<FieldShown>).fieldText).find((one) => one !== undefined) ?? "";
        if (text === shown) return;
        dom.textContent = text.replace(/\r\n?/g, "\n");
        if (shown !== null) dom.classList.add("oak-field-now");
        shown = text;
      };
      paint(decorations as readonly Decoration[]);
      return {
        dom,
        ignoreMutation: () => true,
        update: (next, list) => {
          if (next.type !== node.type || next.attrs.key !== node.attrs.key || next.attrs.person?.key !== node.attrs.person?.key || next.attrs.person?.list !== node.attrs.person?.list) return false;
          paint(list as readonly Decoration[]);
          return true;
        },
      };
    };
  },
});
