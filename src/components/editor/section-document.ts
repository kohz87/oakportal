import { Node } from "@tiptap/core";

// The top of a template: blocks and sections in any order. Sections are not in the "block" group, so this is the only place one fits:
// never in another section, a list, a quote or a table. page is the font and spacing of the whole text (page-letter.ts), null for the default.
export const SectionDocument = Node.create({ name: "doc", topNode: true, content: "(block | oakSection)+", addAttributes: () => ({ page: { default: null, rendered: false } }) });
