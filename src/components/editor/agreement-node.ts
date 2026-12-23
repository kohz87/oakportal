import { Node } from "@tiptap/core";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { agreementBlockHtml } from "@/lib/templates/agreement/agreement-block-html";
import { AGREEMENT_PART_LABELS } from "@/lib/templates/agreement/agreement-part-labels";
import { NAMED_AGREEMENT } from "@/lib/templates/agreement/named-agreement";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { readAgreementPrints } from "./read-agreement-prints";

const DATA = "data-oak-agreement";

// The services, fee table or companies of an engagement letter, one piece between the paragraphs: it can be moved or deleted as a whole, never by
// half. A template shows it with the name of each value; a made letter as it prints, for its own agreement.
export const AgreementNode = Node.create({
  name: OAK_AGREEMENT,
  group: "block",
  atom: true,
  addAttributes() {
    return { prints: { default: { part: "fees", rows: null }, rendered: false } };
  },
  parseHTML() {
    return [{ tag: "div[" + DATA + "]", getAttrs: (element) => readAgreementPrints(element.getAttribute(DATA)) }];
  },
  renderHTML({ node }) {
    const prints = node.attrs.prints as AgreementPrints;
    return ["div", { [DATA]: JSON.stringify(prints), class: "tpl-agr" }, "[" + AGREEMENT_PART_LABELS[prints.part] + "]"];
  },
  addNodeView() {
    return ({ node, editor }) => {
      const dom = document.createElement("div");
      dom.className = "tpl-agr";
      dom.contentEditable = "false";
      let shown = "";
      const paint = (prints: AgreementPrints) => {
        const live = editor.state.doc.attrs.live as LiveState | null | undefined;
        const html = agreementBlockHtml(prints, live?.agreement ?? NAMED_AGREEMENT);
        if (html === shown) return;
        shown = html;
        // The name above the block is drawn by the style sheet, which a screen reader need not read: it is the block's own name too.
        dom.dataset.label = AGREEMENT_PART_LABELS[prints.part];
        dom.setAttribute("role", "group");
        dom.setAttribute("aria-label", AGREEMENT_PART_LABELS[prints.part]);
        // Our own HTML: every value is escaped, and a scope of work was cleaned when the agreement was read (agreement-service-html.ts).
        dom.innerHTML = html;
      };
      paint(node.attrs.prints as AgreementPrints);
      return {
        dom,
        ignoreMutation: () => true,
        update: (next) => {
          if (next.type !== node.type) return false;
          paint(next.attrs.prints as AgreementPrints);
          return true;
        },
      };
    };
  },
});
