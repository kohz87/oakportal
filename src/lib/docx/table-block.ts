import { BorderStyle, Paragraph, Table, TableCell, TableLayoutType, TableRow, WidthType } from "docx";
import { isTag, type Element } from "domhandler";
import { blockNodes } from "./block-nodes";
import { readStyle } from "./read-style";
import { rowsOf } from "./rows-of";
import { spanOf } from "./span-of";
import { takePageBreak } from "./take-page-break";
import type { BlockContext } from "./types";

const LINE = { style: BorderStyle.SINGLE, size: 4, color: "999999" } as const;

// A table with the printed look: full width, thin grey borders, bold header cells, spans kept.
export function tableBlock(el: Element, ctx: BlockContext): (Paragraph | Table)[] {
  const rows = rowsOf(el).map((tr) => tr.children.filter((cell): cell is Element => isTag(cell) && (cell.name === "td" || cell.name === "th")));
  const columns = Math.max(0, ...rows.map((cells) => cells.reduce((sum, cell) => sum + spanOf(cell.attribs.colspan), 0)));
  if (columns === 0) return [];
  const total = Math.max(columns * 400, ctx.widthTwips - ctx.indentTwips);
  const column = Math.floor(total / columns);
  const lead = takePageBreak(ctx) ? [new Paragraph({ pageBreakBefore: true })] : [];
  const table = new Table({
    width: { size: column * columns, type: WidthType.DXA },
    columnWidths: Array.from({ length: columns }, () => column),
    layout: TableLayoutType.FIXED,
    borders: { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: LINE, insideVertical: LINE },
    rows: rows.map(
      (cells, row) =>
        new TableRow({
          cantSplit: ctx.keep !== null || undefined,
          children: cells.map((cell) => {
            const read = readStyle(cell);
            const width = column * spanOf(cell.attribs.colspan);
            const cellCtx: BlockContext = {
              ...ctx,
              widthTwips: Math.max(400, width - 240),
              widthPx: Math.max(20, Math.floor((width - 240) / 15)),
              indentTwips: 0,
              item: null,
              listIndentTwips: 0,
              // A row stays with the next one through its paragraphs; the last row of the block may part from what follows.
              keep: ctx.keep === "group" ? (row < rows.length - 1 ? "all" : "lines") : ctx.keep,
              align: read.align ?? ctx.align,
              style: { ...ctx.style, ...read.run, ...(cell.name === "th" ? { bold: true } : {}) },
            };
            const children = blockNodes(cell.children, cellCtx);
            if (children.length === 0 || !(children[children.length - 1] instanceof Paragraph)) children.push(new Paragraph({ keepNext: cellCtx.keep === "all" || undefined }));
            return new TableCell({
              children,
              width: { size: width, type: WidthType.DXA },
              columnSpan: spanOf(cell.attribs.colspan) > 1 ? spanOf(cell.attribs.colspan) : undefined,
              rowSpan: spanOf(cell.attribs.rowspan) > 1 ? spanOf(cell.attribs.rowspan) : undefined,
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
            });
          }),
        }),
    ),
  });
  return [...lead, table, new Paragraph({ spacing: { after: 0, line: 240 }, keepNext: ctx.keep === "all" || undefined })];
}
