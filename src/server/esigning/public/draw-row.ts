import { ESIGN_COLORS } from "../brand-colors";
import { A4, CONTENT_WIDTH, MARGIN, type Cursor } from "./certificate-cursor";
import { ensureRoom } from "./ensure-room";
import { hexRgb } from "./hex-rgb";
import { rowHeight, type RowCell } from "./row-height";

// Draws one certificate table row: its top is c.y. The cells are wrapped; a row taller than a page is drawn line by line
// (so it can break across pages), without the fill.
export function drawRow(c: Cursor, cells: RowCell[], opts: { fill?: string; rule?: boolean; pad?: number } = {}): void {
  const pad = opts.pad ?? 3;
  const { lines, step, size, height } = rowHeight(c.fonts, cells, pad);
  const drawLine = (text: string, cell: RowCell, x: number, baseline: number) =>
    c.fonts.draw(c.page, text, {
      x,
      y: baseline,
      size: cell.size ?? 9,
      bold: cell.bold,
      color: hexRgb(cell.color ?? ESIGN_COLORS.ink),
      baseDirection: "ltr",
    });
  const x0 = (cell: RowCell, text: string, lineSize: number, bold?: boolean) =>
    cell.right ? MARGIN + cell.x + cell.width - c.fonts.measure(text, lineSize, bold) : MARGIN + cell.x;

  if (height <= A4[1] - 2 * MARGIN - 60) {
    ensureRoom(c, height);
    if (opts.fill) {
      c.page.drawRectangle({ x: MARGIN, y: c.y - height, width: CONTENT_WIDTH, height, color: hexRgb(opts.fill) });
    }
    cells.forEach((cell, index) =>
      (lines[index] ?? []).forEach((text, n) => {
        const cellSize = cell.size ?? 9;
        drawLine(text, cell, x0(cell, text, cellSize, cell.bold), c.y - pad - size - n * step);
      }),
    );
    c.y -= height;
  } else {
    const rows = Math.max(0, ...lines.map((cellLines) => cellLines.length));
    for (let n = 0; n < rows; n += 1) {
      ensureRoom(c, step);
      cells.forEach((cell, index) => {
        const text = lines[index]?.[n];
        if (text !== undefined) drawLine(text, cell, x0(cell, text, cell.size ?? 9, cell.bold), c.y - size);
      });
      c.y -= step;
    }
  }
  if (opts.rule) {
    c.page.drawLine({
      start: { x: MARGIN, y: c.y },
      end: { x: MARGIN + CONTENT_WIDTH, y: c.y },
      thickness: 0.5,
      color: hexRgb(ESIGN_COLORS.hair),
    });
  }
}
