import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { lineWords } from "./line-words";

// The words of every line and list item of a document as it was made, sections that were off too: a line that says something else was written on.
export function madeLineWords({ doc, state }: LiveDocument): Set<string> {
  const words = new Set<string>();
  const read = (node: TiptapNode) => {
    words.add(lineWords(node));
    node.content?.forEach(read);
  };
  for (const node of [doc, ...Object.values(state.sections).flatMap(({ parked, pattern }) => [parked, pattern].filter((one) => one !== null))]) read(node);
  return words;
}
