import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The blocks with a number of their own for each table that was cut in pieces (look.cut): numbers says which one it has instead of each, and is told of new ones. Pieces with one number that print one after the
// other are drawn as one table (settle-cut-tables.ts), so tables from two places must never share one. Gives new nodes.
export function renewCuts(blocks: readonly TiptapNode[], numbers: Map<number, number>, next: () => number): TiptapNode[] {
  return blocks.map((node) => {
    const look = node.attrs?.look as { cut?: unknown } | null | undefined;
    if (node.type === "table" && typeof look?.cut === "number") {
      if (!numbers.has(look.cut)) numbers.set(look.cut, next());
      return { ...node, attrs: { ...node.attrs, look: { ...look, cut: numbers.get(look.cut) } } };
    }
    return node.content ? { ...node, content: renewCuts(node.content, numbers, next) } : node;
  });
}
