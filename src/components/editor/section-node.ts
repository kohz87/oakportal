import { mergeAttributes, Node } from "@tiptap/core";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import { readSectionAttrs } from "./read-section-attrs";

const DATA = "data-oak-section";

// A section of a template: a frame around blocks, with its settings as attributes. It is copied and pasted with its settings.
export const SectionNode = Node.create({
  name: OAK_SECTION,
  content: "block+",
  isolating: true,
  defining: true,
  selectable: false,
  addAttributes() {
    // rendered: false, because parseHTML and renderHTML below carry them all in one attribute.
    return Object.fromEntries(Object.entries({ ...newSectionAttrs("section", "", "required"), posts: null, numberStop: null, partOf: null }).map(([name, value]) => [name, { default: value, rendered: false }]));
  },
  parseHTML() {
    return [{ tag: "section[" + DATA + "]", getAttrs: (element) => readSectionAttrs(element.getAttribute(DATA)) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["section", mergeAttributes(HTMLAttributes, { [DATA]: JSON.stringify(node.attrs), class: "tpl-sec" }), 0];
  },
});
