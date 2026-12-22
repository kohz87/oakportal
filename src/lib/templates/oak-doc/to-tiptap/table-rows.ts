import { blockText } from "@/lib/templates/block-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// merge: "start" and "more" are the first and the following cells of one that reaches down over several rows.
export type WordCell = { span: number; merge: "none" | "start" | "more"; content: TiptapNode[] };

// Rows as the editor's, with cells that reach across columns or down rows. A cell that continues one the table no longer has (it was cut
// there), or has text of its own, stays a cell and is reported.
export function tableRows(cx: Converter, rows: readonly { header: boolean; cells: readonly WordCell[]; place: string }[]): TiptapNode[] {
  // The cells reaching down, by the column they start in.
  let down = new Map<number, { node: TiptapNode; span: number }>();
  return rows.map(({ header, cells, place }) => {
    let column = 0;
    const next = new Map<number, { node: TiptapNode; span: number }>();
    const content: TiptapNode[] = [];
    for (const cell of cells) {
      const above = down.get(column);
      const at = column;
      column += cell.span;
      if (cell.merge === "more" && above?.span === cell.span && cell.content.every((node) => blockText(node).trim() === "")) {
        above.node.attrs = { ...above.node.attrs, rowspan: (Number(above.node.attrs?.rowspan) || 1) + 1 };
        next.set(at, above);
        continue;
      }
      if (cell.merge === "more") {
        cx.place = place;
        addNote(cx, "changed", "merged-cells", "A cell that reached over several rows is separate cells now. Check the table.");
      }
      const node: TiptapNode = { type: header ? "tableHeader" : "tableCell", ...(cell.span > 1 ? { attrs: { colspan: cell.span } } : {}), content: cell.content };
      if (cell.merge !== "none") next.set(at, { node, span: cell.span });
      content.push(node);
    }
    down = next;
    return { type: "tableRow", content };
  });
}
