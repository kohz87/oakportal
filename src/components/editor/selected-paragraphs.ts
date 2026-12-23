import type { Node as ProseNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";

// The paragraphs and headings the selection touches, with their place.
export function selectedParagraphs({ doc, selection }: Pick<EditorState, "doc" | "selection">): { pos: number; node: ProseNode }[] {
  const found = new Map<number, ProseNode>();
  for (const { $from, $to } of selection.ranges) {
    doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
      if (["paragraph", "heading"].includes(node.type.name)) found.set(pos, node);
    });
  }
  return [...found].map(([pos, node]) => ({ pos, node }));
}
