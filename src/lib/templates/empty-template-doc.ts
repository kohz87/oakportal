import type { TiptapNode } from "./tiptap-types";

// The document a new template starts with: one empty paragraph.
export const EMPTY_TEMPLATE_DOC: TiptapNode = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
