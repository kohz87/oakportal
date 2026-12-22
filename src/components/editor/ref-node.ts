import { Node } from "@tiptap/core";
import { OAK_REF, sectionIdSchema } from "@/lib/templates/sections/oak-node-schemas";

const DATA = "data-oak-ref";

// A reference to a section, one piece inside a line. It holds only the section's id; section-decorations.ts writes the name on it, so a
// renamed section shows its new name everywhere at once.
export const RefNode = Node.create({
  name: OAK_REF,
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { sectionId: { default: null, rendered: false } };
  },
  parseHTML() {
    return [
      {
        tag: "span[" + DATA + "]",
        getAttrs: (element) => {
          const sectionId = element.getAttribute(DATA);
          return sectionIdSchema.safeParse(sectionId).success && { sectionId };
        },
      },
    ];
  },
  renderHTML({ node }) {
    return ["span", { [DATA]: String(node.attrs.sectionId), class: "tpl-ref" }];
  },
});
