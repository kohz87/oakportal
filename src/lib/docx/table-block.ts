import { BorderStyle, LineRuleType, Paragraph, Table, TableCell, TableLayoutType, TableRow, VerticalAlignTable, WidthType } from "docx";
import { isTag, type Element } from "domhandler";
import { blockNodes } from "./block-nodes";
import { cellStarts } from "./cell-starts";
import { isWholeRow } from "./is-whole-row";
import { lookColumns } from "./look-columns";
import { readStyle } from "./read-style";
import { rowHeight } from "./row-height";
import { rowsOf } from "./rows-of";
import { spanOf } from "./span-of";
import { takePageBreak } from "./take-page-break";
import { wordLine } from "./word-line";
import type { BlockContext } from "./types";

const LINE = { style: BorderStyle.SINGLE, size: 4, color: "999999" } as const;
const ALIGNS = { top: VerticalAlignTable.TOP, middle: VerticalAlignTable.CENTER, bottom: VerticalAlignTable.BOTTOM } as const;

// A table with the printed look: full width, thin grey borders, bold header cells, spans kept. One with a place, widths and lines of its own has those instead, and no room
// under it. next: the element after it; Word sets two tables without a paragraph between them as one, which is how a table cut in pieces is put together again.
export function tableBlock(el: Element, ctx: BlockContext, next?: Element): (Paragraph | Table)[] {
  const rows = rowsOf(el).map((tr) => tr.children.filter((cell): cell is Element => isTag(cell) && (cell.name === "td" || cell.name === "th")));
  const starts = cellStarts(rows);
  const columns = Math.max(0, ...rows.flatMap((cells, row) => cells.map((cell, place) => starts[row]![place]! + spanOf(cell.attribs.colspan))));
  if (columns === 0) return [];
  const { look } = readStyle(el);
  const own = look?.kind === "table" ? look.look : null;
  const total = own?.width ? Math.round(own.width * 20) : Math.max(columns * 400, ctx.widthTwips - ctx.indentTwips);
  const column = Math.floor(total / columns);
  const widths = own ? lookColumns(rows, columns, total) : Array.from({ length: columns }, () => column);
  const corner = rows[0]?.[0] && readStyle(rows[0][0]).look;
  // Only for a table of a template read since this was known; an older document keeps its place.
  const inside = ctx.insideIndent && corner?.kind === "cell" && corner.look.exact ? corner.look.padding.left : 0;
  const lead = takePageBreak(ctx) ? [new Paragraph({ pageBreakBefore: true })] : [];
  const table = new Table({
    width: { size: own ? widths.reduce((sum, one) => sum + one, 0) : column * columns, type: WidthType.DXA },
    ...(own ? { indent: { size: ctx.indentTwips + Math.round((own.left + inside) * 20), type: WidthType.DXA } } : {}),
    columnWidths: widths,
    layout: TableLayoutType.FIXED,
    borders: { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: LINE, insideVertical: LINE },
    rows: rows.map(
      (cells, row) =>
        new TableRow({
          height: rowHeight(cells),
          cantSplit: ctx.keep !== null || isWholeRow(cells) || undefined,
          children: cells.map((cell, place) => {
            const read = readStyle(cell);
            const from = starts[row]![place]!;
            const width = own ? widths.slice(from, from + spanOf(cell.attribs.colspan)).reduce((sum, one) => sum + one, 0) : column * spanOf(cell.attribs.colspan);
            const drawn = read.look?.kind === "cell" ? read.look.look : null;
            const room = drawn ? Math.round((drawn.padding.left + drawn.padding.right) * 20) : 240;
            const cellCtx: BlockContext = {
              ...ctx,
              widthTwips: Math.max(400, width - room),
              widthPx: Math.max(20, Math.floor((width - room) / 15)),
              indentTwips: 0,
              item: null,
              listIndentTwips: 0,
              // A row stays with the next one through its paragraphs; the last row of the block may part from what follows.
              keep: ctx.keep === "group" ? (row < rows.length - 1 ? "all" : "lines") : ctx.keep,
              align: read.align ?? ctx.align,
              style: { ...ctx.style, ...read.run, ...(cell.name === "th" && !drawn ? { bold: true } : {}) },
            };
            const children = blockNodes(cell.children, cellCtx);
            if (children.length === 0 || !(children[children.length - 1] instanceof Paragraph)) children.push(new Paragraph({ keepNext: cellCtx.keep === "all" || undefined }));
            return new TableCell({
              children,
              width: { size: width, type: WidthType.DXA },
              columnSpan: spanOf(cell.attribs.colspan) > 1 ? spanOf(cell.attribs.colspan) : undefined,
              rowSpan: spanOf(cell.attribs.rowspan) > 1 ? spanOf(cell.attribs.rowspan) : undefined,
              ...(drawn
                ? {
                    margins: { top: Math.round(drawn.padding.top * 20), bottom: Math.round(drawn.padding.bottom * 20), left: Math.round(drawn.padding.left * 20), right: Math.round(drawn.padding.right * 20) },
                    borders: { top: wordLine(drawn.lines.top), bottom: wordLine(drawn.lines.bottom), left: wordLine(drawn.lines.left), right: wordLine(drawn.lines.right) },
                    verticalAlign: ALIGNS[drawn.align],
                  }
                : { margins: { top: 80, bottom: 80, left: 120, right: 120 } }),
            });
          }),
        }),
    ),
  });
  // Something has to stand between it and the end of the text, or a table that has not its own look.
  if (own && next && (next.name !== "table" || readStyle(next).look?.kind === "table")) return [...lead, table];
  if (own) return [...lead, table, new Paragraph({ run: { size: 2 }, spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, keepNext: ctx.keep === "all" || undefined })];
  return [...lead, table, new Paragraph({ spacing: { after: 0, line: 240 }, keepNext: ctx.keep === "all" || undefined })];
}
