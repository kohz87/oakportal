import type { Decoration } from "@tiptap/pm/view";
import { SignatureNode } from "./signature-node";

// What live-decorations.ts tells a signature block to show, line by line.
export type SignatureShown = { signLines: readonly { text: string; mark: "blank" | "filled" | null }[] };

// The signature block of a made document: drawn as it prints, with its person's name and what they sign as, which follow the values.
export const LiveSignatureNode = SignatureNode.extend({
  addAttributes() {
    // Which block of its section it is, and whose when an {{#each}} wrote it out (name-signatures.ts). A copied block carries neither.
    return { ...this.parent?.(), id: { default: null, rendered: false }, person: { default: null, rendered: false } };
  },
  addNodeView() {
    return ({ node, decorations }) => {
      const dom = document.createElement("div");
      dom.contentEditable = "false";
      let shown = "";
      const paint = (list: readonly Decoration[]) => {
        const lines = list.map((one) => (one.spec as Partial<SignatureShown>).signLines).find((one) => one !== undefined) ?? [];
        if (JSON.stringify(lines) === shown) return;
        shown = JSON.stringify(lines);
        dom.replaceChildren(
          ...lines.map(({ text, mark }) => {
            const line = document.createElement("span");
            line.textContent = text;
            if (mark) line.className = "oak-field-" + mark;
            return line;
          }),
        );
      };
      dom.className = "tpl-sign";
      paint(decorations as readonly Decoration[]);
      return {
        dom,
        ignoreMutation: () => true,
        update: (next, list) => {
          if (next.type !== node.type) return false;
          paint(list as readonly Decoration[]);
          return true;
        },
      };
    };
  },
});
