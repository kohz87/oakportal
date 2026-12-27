import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { blockLookOf } from "./block-look-of";
import type { CellLook, TableLook } from "./block-look-types";

// The blocks of a document as they print, one after the other, with the tables that were cut in pieces (look.cut) joined again: only the first piece that prints has the top line of the table and only the last one its
// bottom line, and each other piece goes over the line of the one above it (seam). Which pieces print is known only now: a row may come and go or be there for each person. goesOn: the pieces that print as rows of the one above (cut-table-goes-on.ts), which need no seam. Changes the nodes it is given.
export function settleCutTables(blocks: readonly TiptapNode[], goesOn: ReadonlySet<TiptapNode> = new Set()): void {
  const cutOf = (node: TiptapNode | undefined): number | null => {
    const own = node?.type === "table" ? blockLookOf(node) : null;
    return own?.kind === "table" ? (own.look.cut ?? null) : null;
  };
  // The seam of each piece, set once all of them have been looked at.
  const seams = new Map<TiptapNode, number>();
  blocks.forEach((table, index) => {
    const cut = cutOf(table);
    if (cut === null) return;
    const isFirst = cutOf(blocks[index - 1]) !== cut;
    const isLast = cutOf(blocks[index + 1]) !== cut;
    const rows = table.content ?? [];
    let thickest = 0;
    rows.forEach((row, at) => {
      for (const cell of row.content ?? []) {
        const own = blockLookOf(cell);
        if (own?.kind !== "cell") continue;
        const { edge, ...look }: CellLook = own.look;
        const reaches = at + (Number(cell.attrs?.rowspan) || 1) === rows.length;
        const lines = { ...look.lines, ...(edge && isFirst && at === 0 ? { top: edge.top } : {}), ...(edge && isLast && reaches ? { bottom: edge.bottom } : {}) };
        if (at === 0) thickest = Math.max(thickest, lines.top?.size ?? 0);
        cell.attrs = { ...cell.attrs, look: { ...look, lines } };
      }
    });
    seams.set(table, !isFirst && !goesOn.has(table) && thickest > 0 ? thickest : 0);
  });
  for (const [table, seam] of seams) {
    const look = { ...(table.attrs!.look as TableLook), ...(seam > 0 ? { seam } : {}) };
    delete look.cut;
    table.attrs = { ...table.attrs, look };
  }
}
