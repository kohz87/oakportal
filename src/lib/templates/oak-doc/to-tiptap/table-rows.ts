import type { Element } from "domhandler";
import type { CellLook } from "@/lib/templates/block-look/block-look-types";
import { blockText } from "@/lib/templates/block-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// merge: "start" and "more" are the first and the following cells of one that reaches down over several rows. element: the cell in the file. look:
// its lines and room, once the whole table is read (table-looks.ts).
export type WordCell = { element: Element; look?: CellLook; span: number; merge: "none" | "start" | "more"; content: TiptapNode[] };

// Rows as the editor's, with cells that reach across columns or down rows. A cell that continues one the table no longer has (it was cut
// there), or has text of its own, stays a cell and is reported.
export function tableRows(cx: Converter, rows: readonly { header: boolean; cells: readonly WordCell[]; place: string }[]): TiptapNode[] {
  // The cells reaching down, by the column they start in.
  let down = new Map<number, { node: TiptapNode; span: number }>();
  const made = rows.map(({ header, cells, place }) => {
    let column = 0;
    const next = new Map<number, { node: TiptapNode; span: number }>();
    const content: TiptapNode[] = [];
    for (const cell of cells) {
      const above = down.get(column);
      const at = column;
      column += cell.span;
      if (cell.merge === "more" && above?.span === cell.span && cell.content.every((node) => blockText(node).trim() === "")) {
        const look = above.node.attrs?.look as CellLook | undefined;
        // It ends with the line of its last piece, and is as high as all of them.
        const joined = look && cell.look ? { ...look, lines: { ...look.lines, bottom: cell.look.lines.bottom }, ...(look.edge || cell.look.edge ? { edge: { top: (look.edge ?? look.lines).top, bottom: (cell.look.edge ?? cell.look.lines).bottom } } : {}), ...(look.height && cell.look.height ? { height: Math.min(1200, look.height + cell.look.height) } : {}) } : look;
        above.node.attrs = { ...above.node.attrs, rowspan: (Number(above.node.attrs?.rowspan) || 1) + 1, ...(joined ? { look: joined } : {}) };
        next.set(at, above);
        continue;
      }
      if (cell.merge === "more") {
        cx.place = place;
        addNote(cx, "changed", "merged-cells", "A cell that reached over several rows is separate cells now. Check the table.");
      }
      const node: TiptapNode = { type: header ? "tableHeader" : "tableCell", ...(cell.span > 1 || cell.look ? { attrs: { ...(cell.span > 1 ? { colspan: cell.span } : {}), ...(cell.look ? { look: cell.look } : {}) } } : {}), content: cell.content };
      if (cell.merge !== "none") next.set(at, { node, span: cell.span });
      content.push(node);
    }
    down = next;
    return { type: "tableRow", content };
  });
  // Where a cell that reaches down needs more room than its rows have, Word gives it to the last of them and a browser to all that have no height: the others get the least there is.
  made.forEach(({ content }, at) => {
    const reach = Math.max(1, ...content.map((cell) => Number(cell.attrs?.rowspan) || 1));
    for (const row of made.slice(at, at + reach - 1)) {
      for (const cell of row.content) {
        const look = cell.attrs?.look as CellLook | undefined;
        if (look && !look.height && !cell.attrs?.rowspan) cell.attrs = { ...cell.attrs, look: { ...look, height: 1 } };
      }
    }
  });
  return made;
}
