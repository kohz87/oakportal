import type { TiptapNode } from "./tiptap-types";

// A paragraph that shows a notice instead of content, such as a missing partial.
export function noticeBlock(text: string): TiptapNode {
  return { type: "paragraph", content: [{ type: "text", text }] };
}
