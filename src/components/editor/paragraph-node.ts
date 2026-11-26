import type { JSONContent } from "@tiptap/react";
import { textNode } from "./text-node";

// A paragraph holding one line of text, such as a partial reference or a repeat-block line.
export function paragraphNode(text: string): JSONContent {
  return { type: "paragraph", content: [textNode(text)] };
}
