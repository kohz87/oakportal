import type { Decoration } from "@tiptap/pm/view";
import { SignatureNode } from "./signature-node";

// What live-decorations.ts tells a signature block to show, line by line.
export type SignatureShown = { signLines: readonly { text: string; blank: boolean }[] };

// The signature block of a made document: drawn as it prints, with its person's name and what they sign as, which follow the values.
export const LiveSignatureNode = SignatureNode.extend({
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
          ...lines.map(({ text, blank }) => {
            const line = document.createElement("span");
            line.textContent = text;
            if (blank) line.className = "oak-field-blank";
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
