import type { TiptapNode } from "@/lib/templates/tiptap-types";

const LINES: ReadonlySet<string> = new Set(["paragraph", "heading", "codeBlock", "tableRow"]);

// True for what is one line of the text: a paragraph, a heading or a row of a table.
export function isPersonLine(node: TiptapNode): boolean {
  return LINES.has(node.type);
}
