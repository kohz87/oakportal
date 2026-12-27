import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { blockLookOf } from "./block-look-of";

// The pieces of tables cut at the rows that come and go (look.cut) that print as more rows of the table above them (join-cut-tables.ts): those of a table in which a cell has no width of its own, whose columns are as wide as all its words make them.
// So do the copies of a table made in the editor (join-repeated-tables.ts). A piece of a table whose every width is known stands under the one above by itself (settle-cut-tables.ts). blocks: the document as it prints, not settled yet.
export function cutTableGoesOn(blocks: readonly TiptapNode[]): Set<TiptapNode> {
  const cutOf = (node: TiptapNode): number | null => {
    const own = node.type === "table" ? blockLookOf(node) : null;
    return own?.kind === "table" ? (own.look.cut ?? null) : null;
  };
  const isLoose = (table: TiptapNode) => (table.content ?? []).some((row) => (row.content ?? []).some((cell) => (cell.attrs?.look as { width?: number } | null | undefined)?.width === undefined));
  const found = new Set<TiptapNode>();
  let run: TiptapNode[] = [];
  const end = () => {
    if (run.some(isLoose)) for (const piece of run.slice(1)) found.add(piece);
    run = [];
  };
  for (const node of blocks) {
    if (node.attrs?.goesOn === true) found.add(node);
    const cut = cutOf(node);
    if (cut === null || (run[0] && cutOf(run[0]) !== cut)) end();
    if (cut !== null) run.push(node);
  }
  end();
  return found;
}
