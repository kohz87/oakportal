import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Block } from "./convert-types";

// Blocks as the editor's nodes, with neighbouring list lines gathered into lists, one inside another by depth. A numbered list starts at the
// number its first line has.
export function listNodes(blocks: readonly Pick<Block, "node" | "list">[]): TiptapNode[] {
  const out: TiptapNode[] = [];
  let open: TiptapNode[] = [];
  for (const { node, list } of blocks) {
    if (!list) {
      open = [];
      out.push(node);
      continue;
    }
    const type = list.ordered ? "orderedList" : "bulletList";
    const level = Math.min(list.level, open.length);
    open = open.slice(0, level + 1);
    if (open[level]?.type !== type) {
      const made: TiptapNode = { type, ...(list.ordered && list.number > 1 ? { attrs: { start: list.number } } : {}), content: [] };
      open = [...open.slice(0, level), made];
      const holder = open[level - 1]?.content?.at(-1)?.content ?? out;
      holder.push(made);
    }
    open[level]!.content!.push({ type: "listItem", content: [node] });
  }
  return out;
}
