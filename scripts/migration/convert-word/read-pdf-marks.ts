import type { PDFPageProxy } from "pdfjs-dist";
import { isDarkColour } from "./is-dark-colour";

type Matrix = [number, number, number, number, number, number];
// One letter as printed: where it stands from the top left corner of the page, in points (y is the line it stands on), and how it looks. size: in points. dark: black or nearly.
export type PdfGlyph = { char: string; x: number; end: number; y: number; font: string; size: number; dark: boolean };
// The box around one thing that is drawn, in points from the top left corner.
export type PdfBox = { left: number; top: number; right: number; bottom: number };

const START = { page: [1, 0, 0, 1, 0, 0] as Matrix, font: "", size: 0, room: 0, word: 0, wide: 1, rise: 0, lead: 0, fill: "#000000", stroke: "#000000", thick: 1 };

// Every letter of one page and everything drawn on it, in the order the file draws them.
export async function readPdfMarks(page: PDFPageProxy, OPS: Record<string, number>): Promise<{ glyphs: PdfGlyph[]; boxes: PdfBox[] }> {
  const times = (a: Matrix, b: Matrix): Matrix => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const [list, height] = [await page.getOperatorList(), page.getViewport({ scale: 1 }).height];
  const names = new Map(Object.entries(OPS).map(([name, code]) => [code, name]));
  const [glyphs, boxes, saved]: [PdfGlyph[], PdfBox[], (typeof START)[]] = [[], [], []];
  let now = { ...START };
  let line: Matrix = [1, 0, 0, 1, 0, 0];
  let text = line;
  const move = (x: number, y: number) => (text = line = times(line, [1, 0, 0, 1, x, y]));
  const show = (items: readonly unknown[]) => {
    for (const item of items) {
      if (typeof item === "number") text = times(text, [1, 0, 0, 1, (-item / 1000) * now.size * now.wide, 0]);
      const glyph = item as { unicode?: string; width?: number; isSpace?: boolean } | null;
      if (typeof glyph?.width !== "number") continue;
      const at = times(now.page, text);
      const width = (glyph.width / 1000) * now.size;
      const scale = Math.hypot(at[0], at[1]);
      const y = height - (at[5] + at[3] * now.rise);
      glyphs.push({ char: glyph.unicode ?? "", x: at[4], end: at[4] + width * scale * now.wide, y, font: now.font, size: Math.round(now.size * Math.hypot(at[2], at[3]) * 100) / 100, dark: isDarkColour(now.fill) });
      text = times(text, [1, 0, 0, 1, (width + now.room + (glyph.isSpace ? now.word : 0)) * now.wide, 0]);
    }
  };
  list.fnArray.forEach((code, index) => {
    const args = (list.argsArray[index] ?? []) as never[] & Record<number, unknown>;
    const one = args as unknown as number[];
    switch (names.get(code)) {
      case "save": saved.push({ ...now }); break;
      case "restore": now = saved.pop() ?? { ...START }; break;
      case "transform": now.page = times(now.page, one as unknown as Matrix); break;
      case "paintFormXObjectBegin": saved.push({ ...now }); if (args[0]) now.page = times(now.page, [...(args[0] as ArrayLike<number> as number[])] as Matrix); break;
      case "paintFormXObjectEnd": now = saved.pop() ?? { ...START }; break;
      case "beginText": text = line = [1, 0, 0, 1, 0, 0]; break;
      case "setTextMatrix": text = line = [...(typeof one[0] === "number" ? one : (args[0] as unknown as number[]))] as Matrix; break;
      case "moveText": move(one[0]!, one[1]!); break;
      case "setLeadingMoveText": now.lead = one[1]!; move(one[0]!, one[1]!); break;
      case "setLeading": now.lead = one[0]!; break;
      case "nextLine": move(0, now.lead); break;
      case "setCharSpacing": now.room = one[0]!; break;
      case "setWordSpacing": now.word = one[0]!; break;
      case "setHScale": now.wide = one[0]! / 100; break;
      case "setTextRise": now.rise = one[0]!; break;
      case "setLineWidth": now.thick = one[0]!; break;
      case "setFillRGBColor": now.fill = String(args[0]); break;
      case "setStrokeRGBColor": now.stroke = String(args[0]); break;
      case "setFont": {
        const id = String(args[0]);
        now.font = page.commonObjs.has(id) ? String((page.commonObjs.get(id) as { name?: string }).name ?? "") : "";
        now.size = one[1]!;
        break;
      }
      case "showText": show(args[0] as unknown as unknown[]); break;
      case "constructPath": {
        const [paint, , box] = args as unknown as [number, unknown, ArrayLike<number> | null];
        const how = names.get(paint) ?? "";
        if (!box || !/fill|stroke/i.test(how)) break;
        const [a, b] = [times(now.page, [1, 0, 0, 1, box[0]!, box[1]!]), times(now.page, [1, 0, 0, 1, box[2]!, box[3]!])];
        // The colour of the paper draws nothing anyone sees.
        if ((/fill/i.test(how) ? now.fill : now.stroke).toLowerCase() === "#ffffff") break;
        const half = /fill/i.test(how) ? 0 : (now.thick * Math.hypot(now.page[0], now.page[1])) / 2;
        const [left, right, low, high] = [Math.min(a[4], b[4]), Math.max(a[4], b[4]), Math.min(a[5], b[5]), Math.max(a[5], b[5])];
        const lies = right - left >= high - low;
        boxes.push({ left: left - (lies ? 0 : half), right: right + (lies ? 0 : half), top: height - high - (lies ? half : 0), bottom: height - low + (lies ? half : 0) });
        break;
      }
    }
  });
  return { glyphs, boxes };
}
