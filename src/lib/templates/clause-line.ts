import type { TiptapNode } from "./tiptap-types";

// The line of a template that prints a standard clause: a paragraph with {{> name}} and nothing else.
export function clauseLine(name: string): TiptapNode {
  return { type: "paragraph", content: [{ type: "text", text: "{{> " + name + "}}" }] };
}
