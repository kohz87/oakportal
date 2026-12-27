import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const LINE = { style: "single", size: 0.5 } as const;
const PADDING = { top: 0, right: 5.4, bottom: 0, left: 5.4 };

// How a made-up table with a repeating row is. widths: of its three columns in points, null for one that has none. total: a last row with two cells merged.
export type CutTable = { id: string; cut: number; head: string[]; row: string[]; total: string | null; widths: (number | null)[]; numbered?: boolean };

// The sections a Word table with a row for each director turns into (oak-doc/to-tiptap/word-table.ts): the head, the row, and the total, each a table of its own that prints as part of one.
export function cutTableSections({ id, cut, head, row, total, widths, numbered = false }: CutTable): TiptapNode[] {
  const cell = (text: string, at: number, span = 1): TiptapNode => {
    const own = widths.slice(at, at + span);
    const width = own.every((one) => one !== null) ? own.reduce<number>((sum, one) => sum + one!, 0) : undefined;
    return {
      type: "tableCell",
      attrs: { colspan: span, rowspan: 1, colwidth: null, look: { lines: { top: LINE, right: LINE, bottom: LINE, left: LINE }, padding: PADDING, align: "top", ...(width === undefined ? {} : { width }), edge: { top: { style: "single", size: 1.5 }, bottom: { style: "single", size: 1.5 } } } },
      content: [{ type: "paragraph", attrs: { textAlign: null, look: { before: 0, after: 0 } }, content: [{ type: "text", text }] }],
    };
  };
  const table = (...cells: TiptapNode[]): TiptapNode => ({ type: "table", attrs: { look: { left: 0, cut } }, content: [{ type: "tableRow", content: cells }] });
  const section = (part: string, repeat: string | null, content: TiptapNode): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id + part, "ZZ " + part, "on"), numbered: numbered && part === "head", repeat }, content: [content] });
  return [
    section("head", null, table(...head.map((text, at) => cell(text, at)))),
    section("row", "directors", table(...row.map((text, at) => cell(text, at)))),
    ...(total === null ? [] : [section("total", null, table(cell(total, 0, 2), cell("ZZ 100", 2)))]),
  ];
}
