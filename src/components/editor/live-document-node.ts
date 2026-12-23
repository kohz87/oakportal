import { Node } from "@tiptap/core";

// The top of a live document: sections only, or plain blocks when its template had none, so a section that comes back always has one place
// between its neighbours. The values, and the sections that are off, are an attribute of it: one undo takes back the text and the values together.
// page is the font and spacing of the whole text (page-letter.ts) and margins its own page margins, as its template had them.
export const LiveDocumentNode = Node.create({
  name: "doc",
  topNode: true,
  content: "block+ | oakSection+",
  addAttributes() {
    return { live: { default: null, rendered: false }, page: { default: null, rendered: false }, margins: { default: null, rendered: false } };
  },
});
