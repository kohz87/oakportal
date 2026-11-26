import type { JSONContent } from "@tiptap/react";

// A plain text node for inserting a token or a line of text.
export function textNode(text: string): JSONContent {
  return { type: "text", text };
}
