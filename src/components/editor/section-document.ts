import { Node } from "@tiptap/core";

// The top of a template: blocks and sections in any order. Sections are not in the "block" group, so this is the only place one fits:
// never in another section, a list, a quote or a table. page is the font and spacing of the whole text
// (page-letter.ts), null for the default; margins its own page margins (page-margins-schema.ts), null for the workspace's; emptyDetails whether a detail nobody has prints nothing (empty-details/); fields the fields made in it (own-fields/).
export const SectionDocument = Node.create({ name: "doc", topNode: true, content: "(block | oakSection)+", addAttributes: () => ({ page: { default: null, rendered: false }, margins: { default: null, rendered: false }, emptyDetails: { default: null, rendered: false }, fields: { default: null, rendered: false } }) });
