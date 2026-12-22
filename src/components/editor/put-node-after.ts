import type { Node } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";

// Puts a block after the one the cursor is in, at the nearest level that may hold it. An empty paragraph gives way to it. at is where the
// block now starts.
export function putNodeAfter(state: EditorState, node: Node): { tr: Transaction; at: number } {
  const { $to } = state.selection;
  // A whole block is selected: right after it, in the same section.
  if (!$to.parent.isTextblock) return { tr: state.tr.insert($to.pos, node), at: $to.pos };
  for (let depth = $to.depth; depth > 0; depth -= 1) {
    const parent = $to.node(depth - 1);
    const index = $to.indexAfter(depth - 1);
    if (!parent.canReplaceWith(index, index, node.type)) continue;
    const block = $to.node(depth);
    if (block.isTextblock && block.content.size === 0) return { tr: state.tr.replaceWith($to.before(depth), $to.after(depth), node), at: $to.before(depth) };
    return { tr: state.tr.insert($to.after(depth), node), at: $to.after(depth) };
  }
  const end = state.doc.content.size;
  return { tr: state.tr.insert(end, node), at: end };
}
