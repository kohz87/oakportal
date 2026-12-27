import { Node } from "@tiptap/core";

// The top of a section of the library: plain blocks, and the fields made in it (own-fields/).
export const LibraryDocument = Node.create({ name: "doc", topNode: true, content: "block+", addAttributes: () => ({ fields: { default: null, rendered: false } }) });
